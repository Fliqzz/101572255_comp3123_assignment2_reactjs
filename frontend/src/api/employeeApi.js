import api from './axiosClient';

const FIELDS = ['first_name', 'last_name', 'email', 'position', 'department', 'salary', 'date_of_joining'];

// Builds multipart/form-data so text fields and the image travel in one request.
// The browser sets the Content-Type (with boundary) automatically for FormData.
const toFormData = (values, file, removePicture) => {
  const fd = new FormData();
  FIELDS.forEach((key) => {
    if (values[key] !== undefined && values[key] !== null) fd.append(key, String(values[key]).trim());
  });
  if (file) fd.append('profile_picture', file);
  if (removePicture && !file) fd.append('remove_picture', 'true');
  return fd;
};

export const getEmployees = (signal) => api.get('/emp/employees', { signal }).then((r) => r.data.data);

export const searchEmployees = ({ department, position }, signal) => {
  const params = {};
  if (department?.trim()) params.department = department.trim();
  if (position?.trim()) params.position = position.trim();
  return api.get('/emp/employees/search', { params, signal }).then((r) => r.data.data);
};

export const getEmployee = (id, signal) => api.get(`/emp/employees/${id}`, { signal }).then((r) => r.data.data);

export const createEmployee = (values, file) =>
  api.post('/emp/employees', toFormData(values, file)).then((r) => r.data.data);

export const updateEmployee = (id, values, file, removePicture) =>
  api.put(`/emp/employees/${id}`, toFormData(values, file, removePicture)).then((r) => r.data.data);

export const deleteEmployee = (id) => api.delete('/emp/employees', { params: { eid: id } });
