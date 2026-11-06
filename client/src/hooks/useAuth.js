// Hook to expose auth actions via Redux Toolkit
import { useDispatch, useSelector } from 'react-redux';
import { 
  login, 
  demoLogin, 
  register, 
  verifyOtp, 
  resendOtp, 
  forgotPassword, 
  resetPassword, 
  logout, 
  setUser,
  clearError,
  setPendingVerification
} from '../slices/authSlice';

export const useAuth = () => {
  const dispatch = useDispatch();
  const auth = useSelector(state => state.auth);
  return {
    ...auth,
    login: (payload) => dispatch(login(payload)),
    demoLogin: () => dispatch(demoLogin()),
    register: (payload) => dispatch(register(payload)),
    verifyOtp: (payload) => dispatch(verifyOtp(payload)),
    resendOtp: (payload) => dispatch(resendOtp(payload)),
    forgotPassword: (payload) => dispatch(forgotPassword(payload)),
    resetPassword: (payload) => dispatch(resetPassword(payload)),
    logout: () => dispatch(logout()),
    setUser: (user) => dispatch(setUser(user)),
    clearError: () => dispatch(clearError()),
    setPendingVerification: (email) => dispatch(setPendingVerification(email)),
  };
};
