export const API_BASE = import.meta.env.VITE_API_URL;
export const SERVER_ORIGIN = API_BASE ? API_BASE.replace(/\/api\/?$/, '') : '';

export const resolveImageUrl = (imgPath) => {
  if (!imgPath) return '';
  if (
    imgPath.startsWith('http://') ||
    imgPath.startsWith('https://') ||
    imgPath.startsWith('data:') ||
    imgPath.startsWith('blob:')
  ) {
    return imgPath;
  }
  const normalized = imgPath.startsWith('/') ? imgPath : `/${imgPath}`;
  return `${SERVER_ORIGIN}${normalized}`;
};

export async function apiRequest(endpoint, options = {}) {
  const { body, headers: customHeaders = {}, tokenType, ...rest } = options;
  const isFormData = body instanceof FormData;

  const headers = { ...customHeaders };
  if (!isFormData && body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const useAdminToken =
    tokenType === 'admin' ||
    endpoint.startsWith('/admin') ||
    (tokenType !== 'customer' &&
      typeof window !== 'undefined' &&
      window.location.pathname.startsWith('/admin'));

  try {
    const tokenKey = useAdminToken ? 'mullai_admin_token' : 'mullai_token';
    const token = localStorage.getItem(tokenKey);
    if (token && !headers.Authorization) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // ignore storage errors
  }

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    headers,
    body: isFormData || typeof body === 'string' || body === undefined ? body : JSON.stringify(body),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.message || `API Error (${response.status})`;
    console.error(`[API ERROR] ${options.method || 'GET'} ${endpoint}:`, message);
    throw new Error(message);
  }

  return data;
}
