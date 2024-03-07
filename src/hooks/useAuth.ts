import { useLazyGetProfileQuery } from '@features/profile';
import { useDispatch } from 'react-redux';
import { setUser } from '@features/auth';
import { logoutThunk } from '@features/auth';
import { AppDispatch } from '@app/store';
import { IUser } from '@features/profile';

export const useAuth = () => {
  const dispatch = useDispatch<AppDispatch>();
  const [getUserProfile] = useLazyGetProfileQuery();

  const fetchUser = async (): Promise<IUser> => {
    try {
      const { data: userData } = await getUserProfile().unwrap();
      dispatch(setUser(userData));
      return userData;
    } catch (error) {
      console.error('Failed to fetch user profile:', error);
      throw error;
    }
  };

  const logoutUser = () => {
    dispatch(logoutThunk());
  };

  return { fetchUser, logoutUser };
};
