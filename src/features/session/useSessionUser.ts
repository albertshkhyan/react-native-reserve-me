import { useSelector } from 'react-redux';
import { SessionUser } from '@features/access';

export const useSessionUser = () =>
  useSelector((s: { session: { user: SessionUser | null } }) => s.session.user);
