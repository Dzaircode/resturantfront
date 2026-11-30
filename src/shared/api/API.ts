
import axios from 'axios';

declare global {
  interface Window {
    daroui?: {
      apiPort: number;
      apiBaseUrl: string;
      wsBaseUrl: string;
    };
  }
}

export const API =
  (typeof window !== "undefined" && window.daroui?.apiBaseUrl) ||
  import.meta.env.VITE_API_URL ||
  "http://127.0.0.1:8765";

axios.defaults.timeout = 15000;

export const normalizeImageUrl = (url: string | null | undefined): string | null => {
  if (!url) return null;
  
  // If it's a data URL, return as is
  if (url.startsWith('data:')) return url;
  
  // Normalize URLs produced by older backend deployments.
  if (url.startsWith('http://localhost:8000')) {
    return url.replace('http://localhost:8000', API);
  }
  
  // If it's a relative path starting with /media/ or /static/
  if (url.startsWith('/')) {
    return `${API}${url}`;
  }
  
  // If it's a relative path without leading slash, e.g., "media/..."
  if (url.startsWith('media/') || url.startsWith('static/')) {
    return `${API}/${url}`;
  }
  
  // If it already starts with http:// or https:// (e.g. firebase or cloudinary), return as is
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  
  // Default fallback (e.g. relative path without media prefix)
  return `${API}/media/${url}`;
};