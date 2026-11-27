import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { GoogleDocContentSummary, GoogleDriveDocFile } from '../types';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/documents.readonly',
];

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
SCOPES.forEach((scope) => provider.addScope(scope));
provider.setCustomParameters({
  prompt: 'select_account',
});

// Flag to indicate if we are in the middle of a sign-in flow.
let isSigningIn = false;
// Cache the access token strictly in memory.
let cachedAccessToken: string | null = null;

export const initAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure(user);
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure(null);
    }
  });
};

export const googleSignIn = async (): Promise<{
  user: User;
  accessToken: string;
} | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Google OAuth 액세스 토큰을 가져오지 못했습니다.');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('Sign in error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const logout = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

/**
 * Fetches Google Docs files from the user's Google Drive using Drive API v3
 */
export async function fetchDriveGoogleDocs(
  searchQuery = '',
  pageSize = 30
): Promise<GoogleDriveDocFile[]> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  let q = "mimeType='application/vnd.google-apps.document' and trashed=false";
  const cleanSearch = searchQuery.trim().replace(/'/g, "\\'");
  if (cleanSearch) {
    q += ` and name contains '${cleanSearch}'`;
  }

  const params = new URLSearchParams({
    q,
    pageSize: String(pageSize),
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,modifiedTime,webViewLink,iconLink,owners(displayName,emailAddress))',
  });

  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (res.status === 401 || res.status === 403) {
    cachedAccessToken = null;
    throw new Error('NEEDS_AUTH');
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Google Drive API 요청 실패 (HTTP ${res.status})`
    );
  }

  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

/**
 * Fetches structured document outline and plain text excerpt from Google Docs API v1
 */
export async function fetchGoogleDocMetadataAndOutline(
  documentId: string
): Promise<GoogleDocContentSummary> {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('NEEDS_AUTH');
  }

  const res = await fetch(
    `https://docs.googleapis.com/v1/documents/${encodeURIComponent(documentId)}`,
    {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    }
  );

  if (res.status === 401 || res.status === 403) {
    throw new Error('NEEDS_AUTH_OR_PERMISSION');
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(
      errData?.error?.message || `Google Docs API 조회 실패 (HTTP ${res.status})`
    );
  }

  const doc = await res.json();
  const headings: string[] = [];
  const textChunks: string[] = [];

  const content = doc?.body?.content || [];
  for (const structuralElem of content) {
    const paragraph = structuralElem?.paragraph;
    if (!paragraph) continue;

    const styleType: string = paragraph?.paragraphStyle?.namedStyleType || '';
    const lineText = (paragraph.elements || [])
      .map((el: any) => el?.textRun?.content || '')
      .join('')
      .trim();

    if (!lineText) continue;

    if (styleType.startsWith('HEADING_')) {
      headings.push(lineText);
    }
    textChunks.push(lineText);
  }

  const fullText = textChunks.join('\n');
  return {
    title: doc.title || '제목 없는 문서',
    documentId: doc.documentId || documentId,
    revisionId: doc.revisionId,
    headings: headings.slice(0, 15),
    plainTextExcerpt: fullText.slice(0, 800),
    characterCount: fullText.length,
  };
}
