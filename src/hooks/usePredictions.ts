// usePredictions.js
import { useState, useEffect } from 'react';
import useDebounce from '@hooks/useDebounce';
import { useLazyGetPredictionsQuery } from '@features/googlePlace';

interface IPrediction {
  name: string;
  place_id: string;
}

type IPredictionsData = {
  types: string;
  initialSearchQuery?: string;
};

export const usePredictions = ({
  types,
  initialSearchQuery = '',
}: IPredictionsData) => {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [predictions, setPredictions] = useState<IPrediction[]>([]);
  const [isPredictionLoading, setIsPredictionLoading] = useState(false);
  const [getPredictions] = useLazyGetPredictionsQuery();
  const debouncedSearchQuery = useDebounce(searchQuery, 300);

  useEffect(() => {
    if (!debouncedSearchQuery) {
      setPredictions([]);
      return;
    }

    const fetchPredictions = async () => {
      setIsPredictionLoading(true);
      try {
        const { predictions: foundPredictions } = await getPredictions({
          input: debouncedSearchQuery,
          types,
        }).unwrap();

        setPredictions(
          foundPredictions.map(prediction => ({
            name: prediction.description,
            place_id: prediction.place_id,
          })),
        );
      } catch (error) {
        console.error('Error fetching predictions:', error);
      } finally {
        setIsPredictionLoading(false);
      }
    };

    fetchPredictions();
  }, [debouncedSearchQuery, getPredictions, types]);

  return {
    predictions,
    isPredictionLoading,
    setPredictions,
    searchQuery,
    setSearchQuery,
  };
};
