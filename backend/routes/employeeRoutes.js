const express = require('express');
const ctrl = require('../controllers/employeeController');
const authenticate = require('../middleware/auth');
const uploadProfilePicture = require('../middleware/upload');
const validate = require('../middleware/validate');
const {
  createEmployeeRules,
  updateEmployeeRules,
  eidParamRule,
  eidQueryRule,
  searchRules,
} = require('../validators/employeeValidators');

const router = express.Router();

// Every employee route requires a valid JWT.
router.use(authenticate);

// NOTE: /employees/search must be declared BEFORE /employees/:eid,
// otherwise Express would treat the word "search" as an employee ID.
router.get('/employees/search', searchRules, validate, ctrl.searchEmployees);

router
  .route('/employees')
  .get(ctrl.listEmployees)
  .post(uploadProfilePicture, createEmployeeRules, validate, ctrl.createEmployee)
  .delete(eidQueryRule, validate, ctrl.deleteEmployee);

router
  .route('/employees/:eid')
  .get(eidParamRule, validate, ctrl.getEmployee)
  .put(eidParamRule, uploadProfilePicture, updateEmployeeRules, validate, ctrl.updateEmployee);

module.exports = router;
