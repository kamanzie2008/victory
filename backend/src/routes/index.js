const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');

const AuthCtrl = require('../controllers/AuthController');
const UserCtrl = require('../controllers/UserController');
const StudentCtrl = require('../controllers/StudentController');
const TeacherCtrl = require('../controllers/TeacherController');
const MarksCtrl = require('../controllers/MarksController');
const AcademicCtrl = require('../controllers/AcademicYearController');
const Misc = require('../controllers/MiscControllers');

// Auth
router.post('/auth/register', AuthCtrl.register);
router.post('/auth/login', AuthCtrl.login);
router.get('/auth/profile', auth, AuthCtrl.getProfile);
router.put('/auth/change-password', auth, AuthCtrl.changePassword);

// Users
router.get('/users', auth, role('SUPER_ADMIN', 'DOS'), UserCtrl.getAllUsers);
router.post('/users', auth, role('SUPER_ADMIN', 'DOS'), UserCtrl.createUser);
router.put('/users/:id', auth, role('SUPER_ADMIN', 'DOS'), UserCtrl.updateUser);
router.delete('/users/:id', auth, role('SUPER_ADMIN'), UserCtrl.deleteUser);

// Academic Years
router.get('/academic-years', auth, AcademicCtrl.getAllAcademicYears);
router.post('/academic-years', auth, role('SUPER_ADMIN', 'DOS'), AcademicCtrl.createAcademicYear);
router.put('/academic-years/:id/status', auth, role('SUPER_ADMIN', 'DOS'), AcademicCtrl.updateAcademicYearStatus);
router.get('/academic-years/active', auth, AcademicCtrl.getActiveYear);

// Terms
router.get('/terms', auth, AcademicCtrl.getTerms);
router.post('/terms/:id/open', auth, role('SUPER_ADMIN', 'DOS'), AcademicCtrl.openTerm);
router.post('/terms/:id/close', auth, role('SUPER_ADMIN', 'DOS'), AcademicCtrl.closeTerm);

// Classes
router.get('/classes', auth, Misc.getAllClasses);
router.post('/classes', auth, role('SUPER_ADMIN', 'DOS'), Misc.createClass);
router.put('/classes/:id', auth, role('SUPER_ADMIN', 'DOS'), Misc.updateClass);
router.delete('/classes/:id', auth, role('SUPER_ADMIN'), Misc.deleteClass);

// Subjects
router.get('/subjects', auth, Misc.getAllSubjects);
router.post('/subjects', auth, role('SUPER_ADMIN', 'DOS'), Misc.createSubject);
router.put('/subjects/:id', auth, role('SUPER_ADMIN', 'DOS'), Misc.updateSubject);

// Departments
router.get('/departments', auth, Misc.getAllDepartments);
router.post('/departments', auth, role('SUPER_ADMIN', 'DOS'), Misc.createDepartment);

// Students
router.get('/students', auth, StudentCtrl.getAllStudents);
router.get('/students/:id', auth, StudentCtrl.getStudentById);
router.post('/students', auth, role('SUPER_ADMIN', 'DOS'), StudentCtrl.createStudent);
router.put('/students/:id', auth, role('SUPER_ADMIN', 'DOS'), StudentCtrl.updateStudent);
router.put('/students/:id/status', auth, role('SUPER_ADMIN', 'DOS'), StudentCtrl.updateStudentStatus);
router.delete('/students/:id', auth, role('SUPER_ADMIN'), StudentCtrl.deleteStudent);
router.get('/students/:id/history', auth, StudentCtrl.getStudentAcademicHistory);

// Teachers
router.get('/teachers', auth, TeacherCtrl.getAllTeachers);
router.get('/teachers/dashboard', auth, role('TEACHER'), TeacherCtrl.getTeacherDashboard);
router.get('/teachers/my-assignments', auth, role('TEACHER', 'SUPER_ADMIN', 'DOS'), TeacherCtrl.getMyAssignments);
router.get('/teachers/:id', auth, TeacherCtrl.getTeacherById);
router.post('/teachers', auth, role('SUPER_ADMIN', 'DOS'), TeacherCtrl.createTeacher);
router.put('/teachers/:id', auth, role('SUPER_ADMIN', 'DOS'), TeacherCtrl.updateTeacher);
router.post('/teachers/assign', auth, role('SUPER_ADMIN', 'DOS'), TeacherCtrl.assignTeacher);
router.delete('/teachers/assignments/:id', auth, role('SUPER_ADMIN', 'DOS'), TeacherCtrl.removeAssignment);

// Marks
router.get('/marks', auth, MarksCtrl.getMarksForClass);
router.get('/marks/students', auth, MarksCtrl.getStudentsForMarksEntry);
router.get('/marks/missing', auth, role('SUPER_ADMIN', 'DOS'), MarksCtrl.getMissingMarks);
router.post('/marks/enter', auth, MarksCtrl.enterMarks);
router.post('/marks/submit', auth, role('TEACHER', 'SUPER_ADMIN', 'DOS'), MarksCtrl.submitMarks);
router.post('/marks/approve', auth, role('SUPER_ADMIN', 'DOS'), MarksCtrl.approveMarks);

// Psychomotor Skills
router.get('/psychomotor', auth, Misc.getPsychomotorSkills);
router.post('/psychomotor', auth, Misc.savePsychomotorSkills);

// Reports
router.get('/reports/student/:student_id/:academic_year_id/:term_id', auth, Misc.getReportCard);
router.get('/reports/class', auth, Misc.getClassReport);
router.get('/reports/teacher', auth, role('TEACHER'), Misc.getTeacherReport);
router.get('/reports/class/print', auth, role('TEACHER', 'DOS', 'SUPER_ADMIN'), Misc.printClassReport);

// Promotions
router.post('/promotions', auth, role('SUPER_ADMIN', 'DOS'), Misc.promoteStudents);

// Analytics
router.get('/analytics', auth, role('SUPER_ADMIN', 'DOS'), Misc.getAnalytics);
router.get('/audit-logs', auth, role('SUPER_ADMIN'), Misc.getAuditLogs);

module.exports = router;
