import axios from 'axios';
import { API } from './API';

axios.defaults.withCredentials = true;

export type ResoldArticle = {
  id: number;
  name: string;
  category: string;
  purchase_price: number | string;
  selling_price: number | string;
  stock: number | string;
  unit: string;
  suppliers?: number[];
  supplier_ids?: number[];
  supplier_names?: string[];
  suppliers_list?: string[];
  is_active?: boolean;
  created_at?: string;
  updated_at?: string;
};

export type CreateResoldArticleData = {
  name: string;
  category?: string;
  purchase_price: number;
  selling_price: number;
  stock?: number;
  unit?: string;
  suppliers?: number[];
};

export type UpdateResoldArticleData = {
  name?: string;
  category?: string;
  purchase_price?: number;
  selling_price?: number;
  stock?: number;
  unit?: string;
  suppliers?: number[];
  is_active?: boolean;
};

// Get all resold articles
export async function getResoldArticles(): Promise<ResoldArticle[]> {
  try {
    const response = await axios.get<ResoldArticle[]>(`${API}/resold-articles/`, { withCredentials: true });
    return response.data;
  } catch (error: any) {
    console.error('Error fetching resold articles:', error);
    if (error.response) {
      throw new Error(error.response.data?.error || error.response.data?.detail || 'Failed to fetch resold articles');
    }
    throw new Error('Network error: Failed to fetch resold articles');
  }
}

// Get a single resold article by ID
export async function getResoldArticle(articleId: number): Promise<ResoldArticle> {
  try {
    const response = await axios.get<ResoldArticle>(`${API}/resold-articles/${articleId}/`, { withCredentials: true });
    return response.data;
  } catch (error: any) {
    console.error('Error fetching resold article:', error);
    if (error.response) {
      if (error.response.status === 404) {
        throw new Error('Resold article not found');
      }
      throw new Error(error.response.data?.error || error.response.data?.detail || 'Failed to fetch resold article');
    }
    throw new Error('Network error: Failed to fetch resold article');
  }
}

// Create a new resold article
export async function createResoldArticle(articleData: CreateResoldArticleData): Promise<ResoldArticle> {
  try {
    const response = await axios.post<ResoldArticle>(`${API}/resold-articles/`, articleData, {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  } catch (error: any) {
    console.error('Error creating resold article:', error);
    if (error.response) {
      const errorMessage = error.response.data?.error || 'Failed to create resold article';
      const details = error.response.data?.details;
      if (details) {
        throw new Error(`${errorMessage}: ${JSON.stringify(details)}`);
      }
      throw new Error(errorMessage);
    }
    throw new Error('Network error: Failed to create resold article');
  }
}

// Update a resold article (full update)
export async function updateResoldArticle(articleId: number, articleData: UpdateResoldArticleData): Promise<ResoldArticle> {
  try {
    const response = await axios.put<ResoldArticle>(`${API}/resold-articles/${articleId}/`, articleData, {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  } catch (error: any) {
    console.error('Error updating resold article:', error);
    if (error.response) {
      if (error.response.status === 404) {
        throw new Error('Resold article not found');
      }
      const errorMessage = error.response.data?.error || 'Failed to update resold article';
      const details = error.response.data?.details;
      if (details) {
        throw new Error(`${errorMessage}: ${JSON.stringify(details)}`);
      }
      throw new Error(errorMessage);
    }
    throw new Error('Network error: Failed to update resold article');
  }
}

// Partially update a resold article
export async function patchResoldArticle(articleId: number, articleData: UpdateResoldArticleData): Promise<ResoldArticle> {
  try {
    const response = await axios.patch<ResoldArticle>(`${API}/resold-articles/${articleId}/`, articleData, {
      withCredentials: true,
      headers: {
        'Content-Type': 'application/json',
      },
    });
    return response.data;
  } catch (error: any) {
    console.error('Error updating resold article:', error);
    if (error.response) {
      if (error.response.status === 404) {
        throw new Error('Resold article not found');
      }
      const errorMessage = error.response.data?.error || 'Failed to update resold article';
      const details = error.response.data?.details;
      if (details) {
        throw new Error(`${errorMessage}: ${JSON.stringify(details)}`);
      }
      throw new Error(errorMessage);
    }
    throw new Error('Network error: Failed to update resold article');
  }
}

// Delete a resold article
export async function deleteResoldArticle(articleId: number): Promise<void> {
  try {
    await axios.delete(`${API}/resold-articles/${articleId}/`, { withCredentials: true });
  } catch (error: any) {
    console.error('Error deleting resold article:', error);
    if (error.response) {
      if (error.response.status === 404) {
        throw new Error('Resold article not found');
      }
      throw new Error(error.response.data?.error || error.response.data?.detail || 'Failed to delete resold article');
    }
    throw new Error('Network error: Failed to delete resold article');
  }
}
