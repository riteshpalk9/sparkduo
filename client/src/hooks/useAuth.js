// Hook to expose auth actions via Redux Toolkit
import { useDispatch, useSelector } from 'react-redux';
import { login, demoLogin, register, logout, setUser } from '../slices/authSlice';

export const useAuth = () => {
  const dispatch = useDispatch();
  const auth = useSelector(state => state.auth);
  return {
    ...auth,
    login: (payload) => dispatch(login(payload)),
    demoLogin: () => dispatch(demoLogin()),
    register: (payload) => dispatch(register(payload)),
    logout: () => dispatch(logout()),
    setUser: (user) => dispatch(setUser(user)),
  };
};
