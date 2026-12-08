import { useCallback, useEffect, useRef, useState } from 'react';
import { listFiles } from '../services/fileService';
import { AuthError, NetworkError } from '../services/api';

const SEARCH_DEBOUNCE_MS = 300;

export function useFiles({ space = 'public', path = '', query = '' }) {
  const [debouncedQuery, setDebouncedQuery] = useState(query.trim());
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setDebouncedQuery('');
      return undefined;
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [query]);

  const fetchListing = useCallback(
    async ({ refreshing = false } = {}) => {
      const reqId = ++requestIdRef.current;

      if (refreshing) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      setError(null);

      try {
        const result = await listFiles({
          space,
          path,
          q: debouncedQuery,
        });

        if (reqId !== requestIdRef.current) return;

        // When searching, the backend returns files only (no folders).
        setFolders(debouncedQuery ? [] : result.folders);
        setFiles(result.files);
      } catch (err) {
        if (reqId !== requestIdRef.current) return;

        if (err instanceof AuthError) {
          // 401 handler in apiFetch already signs out the user.
          return;
        }

        if (err instanceof NetworkError) {
          setError('No internet connection. Check your connection and retry.');
        } else {
          setError(err?.message || 'Unable to load files. Please try again.');
        }
      } finally {
        if (reqId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    },
    [space, path, debouncedQuery]
  );

  useEffect(() => {
    fetchListing({ refreshing: false });
  }, [fetchListing]);

  const refresh = useCallback(() => {
    fetchListing({ refreshing: true });
  }, [fetchListing]);

  const retry = useCallback(() => {
    fetchListing({ refreshing: false });
  }, [fetchListing]);

  return {
    folders,
    files,
    isLoading,
    isRefreshing,
    error,
    isSearchActive: Boolean(debouncedQuery),
    refresh,
    retry,
  };
}
