import { RequestError } from '@app/types/error';
import { RequestErrorMessage } from '../constants/errorMessage';

export const getTextFromRequestError = ({ data }: RequestError) => {
  try {
    if ('error' in data) {
      return (
        RequestErrorMessage[data.error] || 'Something went wrong, try again'
      );
    }

    if ('errors' in data) {
      return data.errors;
    }
  } catch (e) {
    return;
  }
};
