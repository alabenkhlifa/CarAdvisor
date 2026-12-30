import { useState, useEffect } from 'react';
import { getVehicle } from '../services/vehicles.api';
import { errorKey } from '../lib/errorKey';
import type { Vehicle } from '@shared/types';

export function useVehicle(id: number) {
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetch() {
      setLoading(true);
      setError(null);

      try {
        const data = await getVehicle(id);
        if (!cancelled) {
          setVehicle(data);
        }
      } catch (err) {
        if (!cancelled) {
          const status = (err as { response?: { status?: number } })?.response?.status;
          setError(status === 404 ? 'carDetail.notFound' : errorKey(err));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetch();

    return () => {
      cancelled = true;
    };
  }, [id]);

  return { vehicle, loading, error };
}
