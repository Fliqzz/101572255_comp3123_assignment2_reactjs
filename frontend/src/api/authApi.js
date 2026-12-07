import api from './axiosClient';

export const signup = ({ username, email, password }) =>
  api.post('/user/signup', { username, email, password }).then((r) => r.data);

// The login field accepts a username OR an email; send whichever the user typed.
export const login = ({ identifier, password }) => {
  const value = identifier.trim();
  const body = value.includes('@') ? { email: value, password } : { username: value, password };
  return api.post('/user/login', body).then((r) => r.data);
};
