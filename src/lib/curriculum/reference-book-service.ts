/**
 * Reference Book Verification Service
 *
 * Verifies reference books supplied by faculty against authoritative external
 * metadata repositories (Google Books API with Open Library fallback).
 *
 * Checks:
 * 1. Book existence
 * 2. Author matching
 * 3. Domain and subject relevance
 */

export interface BookMetadata {
  title: string;
  authors: string[];
  publisher?: string;
  publishedDate?: string;
  description?: string;
  categories?: string[];
  isbn?: string;
  thumbnail?: string;
}

export interface BookVerificationResult {
  exists: boolean;
  authorMatched: boolean;
  relevant: boolean;
  reason?: string;
  bookMetadata?: BookMetadata;
}

/**
 * Normalizes author name tokens for fuzzy matching.
 */
function normalizeAuthorTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !['and', 'dr', 'prof', 'mr', 'ms', 'mrs'].includes(t));
}

/**
 * Checks if candidate author matches input author using token overlap.
 */
function isAuthorMatch(inputAuthor: string, candidateAuthors: string[]): boolean {
  const inputTokens = normalizeAuthorTokens(inputAuthor);
  if (inputTokens.length === 0) return false;

  for (const cand of candidateAuthors) {
    const candTokens = normalizeAuthorTokens(cand);
    // If input has multiple authors separated by 'and' or '&', or comma
    const hasSurnameMatch = inputTokens.some((tok) => candTokens.includes(tok));
    if (hasSurnameMatch) return true;
  }
  return false;
}

/**
 * Domain categorization dictionary to detect obvious cross-domain irrelevance.
 */
interface DomainSignals {
  programming: RegExp;
  photography: RegExp;
  language: RegExp;
  science: RegExp;
  business: RegExp;
  music: RegExp;
  artDesign: RegExp;
}

const DOMAIN_SIGNALS: DomainSignals = {
  programming: /\b(programming|code|coding|software|computer science|algorithm|algorithms|java|python|c\+\+|javascript|typescript|compiler|data structures|database|sql)\b/i,
  photography: /\b(photography|camera|exposure|lenses|aperture|shutter|lighting|portraiture|photo|photographer|dslr|mirrorless|lightroom)\b/i,
  language: /\b(french|spanish|german|italian|japanese|mandarin|grammar|vocabulary|pronunciation|language learning|linguistics|esl)\b/i,
  science: /\b(chemistry|biology|physics|organic chemistry|quantum|biochemistry|molecular|genetics)\b/i,
  business: /\b(business|marketing|accounting|finance|management|communication|corporate|economics)\b/i,
  music: /\b(music|classical|ragas|composition|harmony|melody|instrument|guitar|piano|vocal)\b/i,
  artDesign: /\b(graphic design|fashion|typography|illustration|drawing|painting|visual arts|ui\/ux)\b/i,
};

/**
 * Determines domain category of a given string (subject or book).
 */
function detectDomain(text: string): keyof DomainSignals | 'other' {
  for (const [domain, regex] of Object.entries(DOMAIN_SIGNALS)) {
    if (regex.test(text)) {
      return domain as keyof DomainSignals;
    }
  }
  return 'other';
}

/**
 * Evaluates whether a verified book is academically relevant to the target subject.
 */
export function checkBookRelevance(
  subjectName: string,
  book: BookMetadata
): { relevant: boolean; reason?: string } {
  const subjectLower = subjectName.toLowerCase();
  const bookCombined = `${book.title} ${(book.categories || []).join(' ')} ${book.description || ''}`.toLowerCase();

  const subjectDomain = detectDomain(subjectLower);
  const bookDomain = detectDomain(bookCombined);

  // Cross-domain mismatch check
  if (subjectDomain !== 'other' && bookDomain !== 'other' && subjectDomain !== bookDomain) {
    const domainLabels: Record<keyof DomainSignals, string> = {
      programming: 'computer programming',
      photography: 'photography and visual media',
      language: 'language learning',
      science: 'natural sciences',
      business: 'business and management',
      music: 'music and performing arts',
      artDesign: 'art and design',
    };

    return {
      relevant: false,
      reason: `The referenced book is focused on ${domainLabels[bookDomain]} while the requested subject is ${subjectName}.`,
    };
  }

  // Specific programming language differentiation
  const programmingLanguages = [
    { name: 'java', regex: /\bjava\b(?!script)/i },
    { name: 'javascript', regex: /\b(javascript|js|node\.?js)\b/i },
    { name: 'typescript', regex: /\b(typescript|ts)\b/i },
    { name: 'python', regex: /\bpython\b/i },
    { name: 'c', regex: /\b(c\s+programming|the\s+c\s+programming|ansi\s+c|\bc\s+language)\b/i },
    { name: 'c++', regex: /\b(c\+\+|cpp)\b/i },
    { name: 'c#', regex: /\b(c#|c-sharp)\b/i },
    { name: 'rust', regex: /\brust\b/i },
    { name: 'golang', regex: /\b(golang|go\s+language)\b/i },
  ];

  const subjectLangs = programmingLanguages.filter((l) => l.regex.test(subjectLower));
  if (subjectLangs.length > 0) {
    const bookMatchesSubjectLang = subjectLangs.some((l) => l.regex.test(bookCombined));
    if (!bookMatchesSubjectLang) {
      return {
        relevant: false,
        reason: `The referenced book "${book.title}" is not relevant to ${subjectLangs.map((l) => l.name).join('/')} programming for ${subjectName}.`,
      };
    }
  }

  // Token overlap check between subject keywords and book metadata
  const subjectTokens = subjectLower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['for', 'and', 'the', 'with', 'from', 'into', 'using', 'basics', 'beginners', 'advanced', 'art', 'of'].includes(w));

  if (subjectTokens.length > 0) {
    const hasOverlap = subjectTokens.some((tok) => bookCombined.includes(tok));
    if (hasOverlap) {
      return { relevant: true };
    }
  }

  // If both are within the same identified domain
  if (subjectDomain !== 'other' && bookDomain === subjectDomain) {
    return { relevant: true };
  }

  // If no common domain and no token overlap
  return {
    relevant: false,
    reason: `The referenced book "${book.title}" does not appear to cover the academic topics required for ${subjectName}.`,
  };
}

/**
 * Queries Google Books API for metadata.
 */
async function queryGoogleBooks(title: string, author: string): Promise<BookMetadata[]> {
  const query = `intitle:${encodeURIComponent(title)}+inauthor:${encodeURIComponent(author)}`;
  const url = `https://www.googleapis.com/books/v1/volumes?q=${query}&maxResults=5`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) return [];
    const data = await response.json();
    if (!data.items || !Array.isArray(data.items)) return [];

    return data.items.map((item: any) => {
      const info = item.volumeInfo || {};
      const isbnObj = (info.industryIdentifiers || []).find((id: any) => id.type === 'ISBN_13' || id.type === 'ISBN_10');
      return {
        title: info.title || '',
        authors: Array.isArray(info.authors) ? info.authors : [],
        publisher: info.publisher,
        publishedDate: info.publishedDate,
        description: info.description,
        categories: Array.isArray(info.categories) ? info.categories : [],
        isbn: isbnObj?.identifier,
        thumbnail: info.imageLinks?.thumbnail,
      };
    });
  } catch {
    clearTimeout(timeoutId);
    return [];
  }
}

/**
 * Fallback query to Open Library.
 */
async function queryOpenLibrary(title: string, author: string): Promise<BookMetadata[]> {
  const query = `title=${encodeURIComponent(title)}&author=${encodeURIComponent(author)}`;
  const url = `https://openlibrary.org/search.json?${query}&limit=5`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    if (!response.ok) return [];
    const data = await response.json();
    if (!data.docs || !Array.isArray(data.docs)) return [];

    return data.docs.map((doc: any) => ({
      title: doc.title || '',
      authors: Array.isArray(doc.author_name) ? doc.author_name : [],
      publisher: Array.isArray(doc.publisher) ? doc.publisher[0] : undefined,
      publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : undefined,
      description: typeof doc.first_sentence === 'string' ? doc.first_sentence : undefined,
      categories: Array.isArray(doc.subject) ? doc.subject.slice(0, 5) : [],
      isbn: Array.isArray(doc.isbn) ? doc.isbn[0] : undefined,
    }));
  } catch {
    clearTimeout(timeoutId);
    return [];
  }
}

/**
 * Verifies a reference book title, author, existence, and relevance to the target subject.
 */
export async function verifyReferenceBook(
  bookTitle: string,
  authorName: string,
  subjectName: string
): Promise<BookVerificationResult> {
  const cleanTitle = (bookTitle || '').trim();
  const cleanAuthor = (authorName || '').trim();

  if (!cleanTitle || !cleanAuthor) {
    return {
      exists: false,
      authorMatched: false,
      relevant: false,
      reason: 'Both Book Name and Author Name are required when reference book is enabled.',
    };
  }

  // 1. Query Google Books API
  let candidates = await queryGoogleBooks(cleanTitle, cleanAuthor);

  // 2. Fallback to Open Library if Google Books returns nothing
  if (candidates.length === 0) {
    candidates = await queryOpenLibrary(cleanTitle, cleanAuthor);
  }

  // 3. Fallback to title-only query if strict combined query failed
  if (candidates.length === 0) {
    const fallbackUrl = `https://www.googleapis.com/books/v1/volumes?q=intitle:${encodeURIComponent(cleanTitle)}&maxResults=5`;
    try {
      const resp = await fetch(fallbackUrl);
      if (resp.ok) {
        const d = await resp.json();
        if (d.items && Array.isArray(d.items)) {
          candidates = d.items.map((item: any) => ({
            title: item.volumeInfo?.title || '',
            authors: Array.isArray(item.volumeInfo?.authors) ? item.volumeInfo.authors : [],
            publisher: item.volumeInfo?.publisher,
            publishedDate: item.volumeInfo?.publishedDate,
            description: item.volumeInfo?.description,
            categories: Array.isArray(item.volumeInfo?.categories) ? item.volumeInfo.categories : [],
            isbn: item.volumeInfo?.industryIdentifiers?.[0]?.identifier,
          }));
        }
      }
    } catch {
      // Ignore fallback error
    }
  }

  // If still no candidates found: Book does not exist
  if (candidates.length === 0) {
    return {
      exists: false,
      authorMatched: false,
      relevant: false,
      reason: 'We could not verify this book and author combination. Please check the Book Name and Author Name or select "No" to continue without a reference book.',
    };
  }

  // Find candidate with matching author
  const matchedCandidate = candidates.find((c) => isAuthorMatch(cleanAuthor, c.authors));

  if (!matchedCandidate) {
    return {
      exists: true,
      authorMatched: false,
      relevant: false,
      reason: `The book was found, but the author does not match "${cleanAuthor}". Found author(s): ${candidates[0].authors.join(', ') || 'Unknown'}. Please check the Author Name or select "No" to continue without a reference book.`,
    };
  }

  // Check relevance to subject
  const relevanceCheck = checkBookRelevance(subjectName, matchedCandidate);
  if (!relevanceCheck.relevant) {
    return {
      exists: true,
      authorMatched: true,
      relevant: false,
      reason: relevanceCheck.reason || 'The referenced book was found, but it does not appear to be relevant to the selected subject. Please provide a relevant book or select "No" to continue without a reference book.',
      bookMetadata: matchedCandidate,
    };
  }

  return {
    exists: true,
    authorMatched: true,
    relevant: true,
    bookMetadata: matchedCandidate,
  };
}
