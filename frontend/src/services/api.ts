import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';
import i18n from 'i18next';
import { errorKey } from '../lib/errorKey';

const baseURL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '/api';

const api = axios.create({ baseURL });

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string }>) => {
    const status = error.response?.status;
    const silent = (error.config as { silent?: boolean } | undefined)?.silent;

    if (!silent && status && (status >= 500 || status === 429)) {
      // One toast per kind, however many requests failed together
      const key = errorKey(error);
      toast.error(i18n.t(key), { id: key });
    }

    return Promise.reject(error);
  },
);

export default api;
