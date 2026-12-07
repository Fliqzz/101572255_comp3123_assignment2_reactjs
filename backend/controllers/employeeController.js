const Employee = require('../models/Employee');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const escapeRegex = require('../utils/escapeRegex');
const logger = require('../utils/logger');
const { toPublicPath, removeStoredFile } = require('../utils/fileStorage');

const EDITABLE_FIELDS = ['first_name', 'last_name', 'email', 'position', 'salary', 'date_of_joining', 'department'];

const pickEditable = (body) =>
  EDITABLE_FIELDS.reduce((acc, key) => {
    if (body[key] !== undefined) acc[key] = body[key];
    return acc;
  }, {});

// Loads an employee and enforces ownership.
//   404 -> no employee with that ID
//   403 -> employee exists but belongs to another user
async function findOwnedEmployee(eid, userId) {
  const employee = await Employee.findById(eid);
  if (!employee) throw new AppError(404, 'Employee not found.');
  if (employee.user.toString() !== userId) {
    logger.warn(`Authorization failed: user=${userId} tried to access employee=${eid}`);
    throw new AppError(403, 'You do not have permission to access this employee.');
  }
  return employee;
}

// GET /api/v1/emp/employees -> 200
exports.listEmployees = asyncHandler(async (req, res) => {
  const employees = await Employee.find({ user: req.user.id }).sort({ created_at: -1 });
  res.status(200).json({ success: true, count: employees.length, data: employees });
});

// GET /api/v1/emp/employees/search?department=&position= -> 200
exports.searchEmployees = asyncHandler(async (req, res) => {
  const department = (req.query.department || '').trim();
  const position = (req.query.position || '').trim();

  // Owner filter is ALWAYS applied first, so search can never return other users' employees.
  const filter = { user: req.user.id };
  if (department) filter.department = { $regex: escapeRegex(department), $options: 'i' };
  if (position) filter.position = { $regex: escapeRegex(position), $options: 'i' };

  const employees = await Employee.find(filter).sort({ last_name: 1, first_name: 1 });
  logger.info(`Search by user=${req.user.id} department="${department}" position="${position}" results=${employees.length}`);
  res.status(200).json({ success: true, count: employees.length, data: employees });
});

// GET /api/v1/emp/employees/:eid -> 200
exports.getEmployee = asyncHandler(async (req, res) => {
  const employee = await findOwnedEmployee(req.params.eid, req.user.id);
  res.status(200).json({ success: true, data: employee });
});

// POST /api/v1/emp/employees (JSON or multipart/form-data) -> 201
exports.createEmployee = asyncHandler(async (req, res) => {
  const employee = new Employee({
    ...pickEditable(req.body),
    user: req.user.id, // owner comes from the verified JWT only
    profile_picture: req.file ? toPublicPath(req.file.filename) : null,
  });
  await employee.save();
  logger.info(`Employee created ${employee._id} by user=${req.user.id}${req.file ? ' (with picture)' : ''}`);
  res.status(201).json({ success: true, message: 'Employee created successfully.', data: employee });
});

// PUT /api/v1/emp/employees/:eid (JSON or multipart/form-data) -> 200
exports.updateEmployee = asyncHandler(async (req, res) => {
  const employee = await findOwnedEmployee(req.params.eid, req.user.id);
  const updates = pickEditable(req.body);
  const removePicture = String(req.body.remove_picture) === 'true';

  if (Object.keys(updates).length === 0 && !req.file && !removePicture) {
    throw new AppError(400, 'Provide at least one field to update.');
  }

  const oldPicture = employee.profile_picture;
  Object.assign(employee, updates);
  if (req.file) employee.profile_picture = toPublicPath(req.file.filename);
  else if (removePicture) employee.profile_picture = null;

  await employee.save();

  // Only remove the old file after the database update succeeded.
  if (oldPicture && oldPicture !== employee.profile_picture) await removeStoredFile(oldPicture);

  logger.info(`Employee updated ${employee._id} by user=${req.user.id}`);
  res.status(200).json({ success: true, message: 'Employee updated successfully.', data: employee });
});

// DELETE /api/v1/emp/employees?eid=xxx -> 204
exports.deleteEmployee = asyncHandler(async (req, res) => {
  const employee = await findOwnedEmployee(req.query.eid, req.user.id);
  await Employee.deleteOne({ _id: employee._id, user: req.user.id });
  await removeStoredFile(employee.profile_picture);
  logger.info(`Employee deleted ${employee._id} by user=${req.user.id}`);
  res.status(204).send();
});
