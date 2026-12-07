const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const { ROLES } = User;
const Specialization = require('../models/Specialization');
const ClassGroup = require('../models/ClassGroup');
const Subject = require('../models/Subject');
const CourseOffering = require('../models/CourseOffering');
const Attendance = require('../models/Attendance');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const StudyMaterial = require('../models/StudyMaterial');
const Announcement = require('../models/Announcement');
const Complaint = require('../models/Complaint');
const Performance = require('../models/Performance');
const GradeCard = require('../models/GradeCard');
const Notification = require('../models/Notification');

dotenv.config({ path: path.join(__dirname, '..', '.env') });

function ensureSampleFiles() {
  const resourcesDir = path.join(__dirname, '..', 'uploads', 'resources');
  const submissionsDir = path.join(__dirname, '..', 'uploads', 'submissions');
  fs.mkdirSync(resourcesDir, { recursive: true });
  fs.mkdirSync(submissionsDir, { recursive: true });
  fs.writeFileSync(path.join(submissionsDir, '.gitkeep'), '');

  const samples = [
    {
      name: 'Java_Generics_Collections_Guide.pdf',
      content: '%PDF-1.4\n% Smart Classroom Sample Resource: Programming Abstractions using Java\n',
    },
    {
      name: 'Backend_Express_Mongo_Architecture.pdf',
      content: '%PDF-1.4\n% Smart Classroom Sample Resource: Back End Engineering-II\n',
    },
    {
      name: 'AIML_Supervised_Learning_Slides.pptx',
      content: 'Smart Classroom Sample Presentation: Artificial Intelligence and Machine Learning\n',
    },
    {
      name: 'System_Design_Scalability_Brief.pdf',
      content: '%PDF-1.4\n% Smart Classroom Assignment Brief: System Design\n',
    },
    {
      name: 'Sample_Student_Submission.pdf',
      content: '%PDF-1.4\n% Sample Submitted Assignment Document\n',
    },
  ];

  for (const file of samples) {
    const dest = file.name.includes('Submission') ? submissionsDir : resourcesDir;
    fs.writeFileSync(path.join(dest, file.name), file.content);
  }
}

function utcDate(year, month, day) {
  return new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
}

async function seed() {
  await connectDB();
  ensureSampleFiles();

  console.log('Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Specialization.deleteMany({}),
    ClassGroup.deleteMany({}),
    Subject.deleteMany({}),
    CourseOffering.deleteMany({}),
    Attendance.deleteMany({}),
    Assignment.deleteMany({}),
    Submission.deleteMany({}),
    StudyMaterial.deleteMany({}),
    Announcement.deleteMany({}),
    Complaint.deleteMany({}),
    Performance.deleteMany({}),
    GradeCard.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  console.log('Creating Specialization & Class Group (Sem 5 — G2 — AFS)...');
  const afs = await Specialization.create({
    code: 'AFS',
    name: 'AFS Specialization',
    description: 'Semester 5 Curriculum — Specialization AFS',
  });

  const g2Class = await ClassGroup.create({
    name: 'G2',
    semester: 5,
    specialization: afs._id,
    academicYear: '2026–27',
  });

  console.log('Creating Admin, Demo Faculty, and G2 Student...');
  const admin = await User.create({
    name: 'Prof. Rajesh Kulkarni',
    email: 'admin@smartclassroom.edu',
    password: 'Admin@123',
    role: ROLES.ADMIN,
    className: 'Department of Computer Science',
    section: 'Administration',
  });

  const facultySpecs = [
    { name: 'Dr. Meera Khanna', email: 'meera.khanna@smartclassroom.edu', facultyId: 'FAC101' },
    { name: 'Prof. Ritu Malhotra', email: 'ritu.malhotra@smartclassroom.edu', facultyId: 'FAC102' },
    { name: 'Prof. Aarav Sharma', email: 'aarav.sharma@smartclassroom.edu', facultyId: 'FAC103' },
    { name: 'Dr. Nisha Kapoor', email: 'nisha.kapoor@smartclassroom.edu', facultyId: 'FAC104' },
    { name: 'Prof. Karan Mehta', email: 'karan.mehta@smartclassroom.edu', facultyId: 'FAC105' },
    { name: 'Dr. Ishita Verma', email: 'ishita.verma@smartclassroom.edu', facultyId: 'FAC106' },
    { name: 'Prof. Ananya Sethi', email: 'ananya.sethi@smartclassroom.edu', facultyId: 'FAC107' },
  ];

  const facultyUsers = {};
  for (const f of facultySpecs) {
    facultyUsers[f.name] = await User.create({
      name: f.name,
      email: f.email,
      facultyId: f.facultyId,
      department: 'Department of Computer Science',
      password: 'Teacher@123',
      role: ROLES.TEACHER,
      className: 'Department of Computer Science',
      section: 'Faculty',
    });
  }

  const student = await User.create({
    name: 'Aarav Verma',
    email: 'aarav.verma@smartclassroom.edu',
    rollNumber: 'CSE2401',
    password: 'Student@123',
    role: ROLES.STUDENT,
    classGroup: g2Class._id,
    specialization: afs._id,
    semester: 5,
    cgpa: 8.64,
    className: 'Semester 5 — AFS',
    section: 'G2',
  });

  const student2 = await User.create({
    name: 'Simran Puri',
    email: 'simran.puri@smartclassroom.edu',
    rollNumber: 'CSE2402',
    password: 'Student@123',
    role: ROLES.STUDENT,
    classGroup: g2Class._id,
    specialization: afs._id,
    semester: 5,
    cgpa: 9.18,
    className: 'Semester 5 — AFS',
    section: 'G2',
  });

  const extraStudents = [
    { name: 'Kritika Tanwar', email: 'kritika.tanwar@smartclassroom.edu', rollNumber: 'CSE2403', cgpa: 8.92 },
    { name: 'Rohan Malhotra', email: 'rohan.malhotra@smartclassroom.edu', rollNumber: 'CSE2404', cgpa: 7.85 },
    { name: 'Ishaan Bansal', email: 'ishaan.bansal@smartclassroom.edu', rollNumber: 'CSE2405', cgpa: 8.34 },
    { name: 'Ananya Deshmukh', email: 'ananya.deshmukh@smartclassroom.edu', rollNumber: 'CSE2406', cgpa: 9.41 },
  ];

  for (const s of extraStudents) {
    await User.create({
      ...s,
      password: 'Student@123',
      role: ROLES.STUDENT,
      classGroup: g2Class._id,
      specialization: afs._id,
      semester: 5,
      className: 'Semester 5 — AFS',
      section: 'G2',
    });
  }

  console.log('Creating 7 Official Semester 5 AFS Subjects (24 Credits)...');
  const officialSubjects = [
    {
      name: 'Programming Abstractions using Java',
      code: '24CSE0302',
      credits: 4,
      faculty: 'Dr. Meera Khanna',
      accentColor: '#4f46e5',
      sessionLabel: '09:00 AM Lecture',
      statuses: ['Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present', 'Present'], // 11/12 = 91.67%
    },
    {
      name: 'Numerical Aptitude & Logical Reasoning-I',
      code: '25UNI0110',
      credits: 3,
      faculty: 'Prof. Ritu Malhotra',
      accentColor: '#0284c7',
      sessionLabel: '10:00 AM Lecture',
      statuses: ['Present', 'Present', 'Absent', 'Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present'], // 8/10 = 80%
    },
    {
      name: 'Back End Engineering-II',
      code: '24CSE0305',
      credits: 4,
      faculty: 'Prof. Aarav Sharma',
      accentColor: '#0d9488',
      sessionLabel: '11:00 AM Lecture',
      statuses: ['Present', 'Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present', 'Present', 'Absent', 'Present', 'Present'], // 10/12 = 83.33%
    },
    {
      name: 'Artificial Intelligence and Machine Learning',
      code: '24CSE0301',
      credits: 3,
      faculty: 'Dr. Nisha Kapoor',
      accentColor: '#7c3aed',
      sessionLabel: '12:00 PM Lecture',
      statuses: ['Present', 'Absent', 'Present', 'Absent', 'Present', 'Present', 'Absent', 'Present', 'Absent', 'Present', 'Present', 'Absent'], // 7/12 = 58.33% (Below 75%)
    },
    {
      name: 'Algorithm Design & Implementation',
      code: '24CSE0303',
      credits: 4,
      faculty: 'Prof. Karan Mehta',
      accentColor: '#d97706',
      sessionLabel: '02:00 PM Lecture',
      statuses: ['Present', 'Present', 'Absent', 'Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present', 'Absent', 'Present'], // 9/12 = 75.0% (Exact 75%)
    },
    {
      name: 'System Design',
      code: '24CSE0306',
      credits: 3,
      faculty: 'Dr. Ishita Verma',
      accentColor: '#db2777',
      sessionLabel: '03:00 PM Lecture',
      statuses: ['Present', 'Present', 'Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present', 'Present'], // 9/10 = 90%
    },
    {
      name: 'Business and Professional Communication / Art of Communication-II',
      code: '24UNI0133 / 25UNI0113',
      credits: 3,
      faculty: 'Prof. Ananya Sethi',
      accentColor: '#059669',
      sessionLabel: '04:00 PM Seminar',
      statuses: ['Present', 'Absent', 'Present', 'Present', 'Present', 'Present', 'Absent', 'Present', 'Present', 'Present'], // 8/10 = 80%
    },
  ];

  const createdSubjects = {};
  const now = new Date();
  const yr = now.getFullYear();
  const mo = now.getMonth() + 1;
  const attendanceDocs = [];

  for (const item of officialSubjects) {
    const subj = await Subject.create({
      name: item.name,
      code: item.code,
      credits: item.credits,
      semester: 5,
      specialization: afs._id,
      accentColor: item.accentColor,
    });
    createdSubjects[item.code] = subj;

    const teacherUser = facultyUsers[item.faculty];
    await CourseOffering.create({
      classGroup: g2Class._id,
      subject: subj._id,
      teacher: teacherUser._id,
      academicYear: '2026–27',
    });

    item.statuses.forEach((status, idx) => {
      const day = Math.min(28, idx + 1);
      attendanceDocs.push({
        student: student._id,
        subject: subj._id,
        date: utcDate(yr, mo, day),
        sessionLabel: item.sessionLabel,
        status,
        markedBy: teacherUser._id,
      });
    });
  }

  await Attendance.insertMany(attendanceDocs);

  console.log('Creating assignments & submissions...');
  const daysFromNow = (d) => new Date(Date.now() + d * 24 * 60 * 60 * 1000);

  const a1 = await Assignment.create({
    title: 'Java Generics & Custom Collection Framework',
    description:
      'Design a type-safe generic repository pattern in Java using bounded type parameters, iterators, and custom comparators.',
    subject: createdSubjects['24CSE0302']._id,
    teacher: facultyUsers['Dr. Meera Khanna']._id,
    deadline: daysFromNow(-4),
    maxMarks: 25,
    attachmentUrl: '/uploads/resources/Java_Generics_Collections_Guide.pdf',
    attachmentName: 'Java_Generics_Collections_Guide.pdf',
  });

  const a1Active = await Assignment.create({
    title: 'Java Streams & Concurrency Lab',
    description:
      'Implement a multi-threaded data processing pipeline using ExecutorService and Java Stream collectors.',
    subject: createdSubjects['24CSE0302']._id,
    teacher: facultyUsers['Dr. Meera Khanna']._id,
    deadline: daysFromNow(2),
    maxMarks: 20,
    attachmentUrl: '/uploads/resources/Java_Generics_Collections_Guide.pdf',
    attachmentName: 'Java_Generics_Collections_Guide.pdf',
  });

  await Assignment.create({
    title: 'RESTful API & JWT Role Authorization Lab',
    description:
      'Build a modular Express.js REST service with Mongoose schemas, bcrypt password hashing, and role-based middleware protection.',
    subject: createdSubjects['24CSE0305']._id,
    teacher: facultyUsers['Prof. Aarav Sharma']._id,
    deadline: daysFromNow(3),
    maxMarks: 25,
    attachmentUrl: '/uploads/resources/Backend_Express_Mongo_Architecture.pdf',
    attachmentName: 'Backend_Express_Mongo_Architecture.pdf',
  });

  await Assignment.create({
    title: 'Dynamic Programming & Graph Shortest-Path Analysis',
    description:
      'Compare Dijkstra, Bellman-Ford, and Floyd-Warshall algorithms on sparse vs dense weighted graphs with empirical time complexity plots.',
    subject: createdSubjects['24CSE0303']._id,
    teacher: facultyUsers['Prof. Karan Mehta']._id,
    deadline: daysFromNow(6),
    maxMarks: 20,
  });

  await Assignment.create({
    title: 'High-Level Architecture for Distributed URL Shortener',
    description:
      'Prepare capacity estimation, database sharding strategy, caching layer, and rate-limiter design documentation.',
    subject: createdSubjects['24CSE0306']._id,
    teacher: facultyUsers['Dr. Ishita Verma']._id,
    deadline: daysFromNow(10),
    maxMarks: 30,
    attachmentUrl: '/uploads/resources/System_Design_Scalability_Brief.pdf',
    attachmentName: 'System_Design_Scalability_Brief.pdf',
  });

  await Submission.create({
    assignment: a1._id,
    student: student._id,
    fileUrl: '/uploads/submissions/Sample_Student_Submission.pdf',
    fileName: 'Aarav_Verma_Java_Generics_Report.pdf',
    fileSize: 218400,
    notes: 'Implemented GenericRepository<T> with custom Comparator and unit test cases.',
    submittedAt: daysFromNow(-5),
    status: 'Reviewed',
    marks: 23,
    feedback: 'Clean abstraction and proper wildcard usage. Great submission!',
  });

  await Submission.create({
    assignment: a1Active._id,
    student: student2._id,
    fileUrl: '/uploads/submissions/Sample_Student_Submission.pdf',
    fileName: 'Simran_Puri_Java_Streams_Lab.pdf',
    fileSize: 194200,
    notes: 'Completed ExecutorService pipeline with thread-safe collectors.',
    submittedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    status: 'Submitted',
  });

  console.log('Creating study materials...');
  await StudyMaterial.insertMany([
    {
      title: 'Java Generics, Streams & Functional Interfaces',
      description: 'Unit 2 reference notes covering bounded generics, lambdas, and Stream pipelines.',
      subject: createdSubjects['24CSE0302']._id,
      uploadedBy: facultyUsers['Dr. Meera Khanna']._id,
      type: 'PDF',
      fileUrl: '/uploads/resources/Java_Generics_Collections_Guide.pdf',
      fileName: 'Java_Generics_Collections_Guide.pdf',
      fileSizeLabel: '1.2 MB',
    },
    {
      title: 'Node.js, Express Middleware & MongoDB Indexing',
      description: 'Complete backend architecture handbook for Semester 5 Back End Engineering-II.',
      subject: createdSubjects['24CSE0305']._id,
      uploadedBy: facultyUsers['Prof. Aarav Sharma']._id,
      type: 'PDF',
      fileUrl: '/uploads/resources/Backend_Express_Mongo_Architecture.pdf',
      fileName: 'Backend_Express_Mongo_Architecture.pdf',
      fileSizeLabel: '1.5 MB',
    },
    {
      title: 'Supervised Learning & Neural Networks Deck',
      description: 'Lecture slides covering Decision Trees, SVMs, Gradient Descent, and Backpropagation.',
      subject: createdSubjects['24CSE0301']._id,
      uploadedBy: facultyUsers['Dr. Nisha Kapoor']._id,
      type: 'PPT',
      fileUrl: '/uploads/resources/AIML_Supervised_Learning_Slides.pptx',
      fileName: 'AIML_Supervised_Learning_Slides.pptx',
      fileSizeLabel: '2.8 MB',
    },
    {
      title: 'System Design Primer & Scalability Patterns',
      description: 'Curated external reference on consistent hashing, load balancers, and caching.',
      subject: createdSubjects['24CSE0306']._id,
      uploadedBy: facultyUsers['Dr. Ishita Verma']._id,
      type: 'LINK',
      externalUrl: 'https://github.com/donnemartin/system-design-primer',
    },
  ]);

  console.log('Creating announcements...');
  await Announcement.insertMany([
    {
      title: 'Semester 5 (G2 — AFS) Mid-Term Practical Schedule',
      description:
        'Lab evaluations for 24CSE0302 (Java) and 24CSE0305 (Back End Engineering-II) will be held next week in Lab Block B.',
      author: admin._id,
      priority: 'Urgent',
      isPinned: true,
      targetAudience: 'STUDENT',
      publishedAt: daysFromNow(-1),
    },
    {
      title: '75% Attendance Requirement Advisory for 2026–27',
      description:
        'All Semester 5 AFS students must maintain at least 75% attendance in each of the 7 registered subjects. Check your Attendance section regularly to stay on track.',
      author: admin._id,
      priority: 'Important',
      isPinned: true,
      targetAudience: 'ALL',
      publishedAt: daysFromNow(-2),
    },
    {
      title: '24CSE0301 AI & ML Doubt-Clearing Workshop',
      description:
        'An extra session on Feature Engineering and Model Evaluation will be held this Friday at 4:00 PM in Room 302.',
      author: facultyUsers['Dr. Nisha Kapoor']._id,
      priority: 'Normal',
      isPinned: false,
      targetAudience: 'STUDENT',
      publishedAt: daysFromNow(-3),
    },
  ]);

  console.log('Creating complaints...');
  await Complaint.insertMany([
    {
      title: 'Projector HDMI cable faulty in G2 Classroom (Room 304)',
      category: 'Infrastructure',
      description:
        'The HDMI cable at the podium flickers intermittently during Back End Engineering-II lectures.',
      student: student._id,
      status: 'Resolved',
      adminResponse: 'Replaced the HDMI adapter and tested with faculty laptops.',
      statusHistory: [
        { status: 'Pending', note: 'Complaint submitted by student.', updatedAt: daysFromNow(-10) },
        { status: 'In Progress', note: 'Assigned to Campus IT Maintenance.', updatedAt: daysFromNow(-8) },
        { status: 'Resolved', note: 'Cable replaced and verified.', updatedAt: daysFromNow(-6) },
      ],
    },
    {
      title: 'Library Wi-Fi drops near 2nd Floor Study Wing',
      category: 'Technical',
      description: 'Campus Wi-Fi disconnects frequently during afternoon self-study hours.',
      student: student._id,
      status: 'In Progress',
      adminResponse: 'Network Operations is upgrading the access point firmware.',
      statusHistory: [
        { status: 'Pending', note: 'Complaint submitted by student.', updatedAt: daysFromNow(-3) },
        { status: 'In Progress', note: 'Escalated to Network Operations.', updatedAt: daysFromNow(-1) },
      ],
    },
  ]);

  console.log('Creating academic performance records...');
  await Performance.insertMany([
    {
      student: student._id,
      subject: createdSubjects['24CSE0302']._id,
      assessmentTitle: 'Mid-Term Exam',
      assessmentType: 'Midterm',
      marksObtained: 43,
      maxMarks: 50,
      date: daysFromNow(-14),
      feedback: 'Strong command over OOP abstractions and Java Collections.',
      gradedBy: facultyUsers['Dr. Meera Khanna']._id,
    },
    {
      student: student._id,
      subject: createdSubjects['24CSE0305']._id,
      assessmentTitle: 'Express & MongoDB Practical Quiz',
      assessmentType: 'Quiz',
      marksObtained: 18,
      maxMarks: 20,
      date: daysFromNow(-11),
      feedback: 'Clean REST route structuring and validation.',
      gradedBy: facultyUsers['Prof. Aarav Sharma']._id,
    },
    {
      student: student._id,
      subject: createdSubjects['24CSE0301']._id,
      assessmentTitle: 'Supervised Learning Lab',
      assessmentType: 'Lab',
      marksObtained: 20,
      maxMarks: 25,
      date: daysFromNow(-8),
      feedback: 'Good model evaluation; include confusion matrix analysis.',
      gradedBy: facultyUsers['Dr. Nisha Kapoor']._id,
    },
    {
      student: student._id,
      subject: createdSubjects['24CSE0303']._id,
      assessmentTitle: 'Greedy & DP Quiz 1',
      assessmentType: 'Quiz',
      marksObtained: 17,
      maxMarks: 20,
      date: daysFromNow(-6),
      feedback: 'Accurate recurrence derivations.',
      gradedBy: facultyUsers['Prof. Karan Mehta']._id,
    },
    {
      student: student._id,
      subject: createdSubjects['24CSE0306']._id,
      assessmentTitle: 'Scalability & Caching Case Study',
      assessmentType: 'Assignment',
      marksObtained: 22,
      maxMarks: 25,
      date: daysFromNow(-4),
      feedback: 'Well-reasoned trade-offs between Redis caching and DB reads.',
      gradedBy: facultyUsers['Dr. Ishita Verma']._id,
    },
  ]);

  console.log('Creating semester grade cards...');
  await GradeCard.insertMany([
    {
      student: student._id,
      semester: 1,
      academicYear: '2024–25',
      sgpa: 8.42,
      cgpa: 8.42,
      subjects: [
        { subjectCode: '24CSE0101', subjectName: 'Problem Solving using C', credits: 4, grade: 'A+' },
        { subjectCode: '24MAT0101', subjectName: 'Engineering Mathematics-I', credits: 4, grade: 'A' },
        { subjectCode: '24PHY0101', subjectName: 'Applied Physics', credits: 4, grade: 'A' },
        { subjectCode: '24CSE0102', subjectName: 'Digital Electronics & Logic Design', credits: 3, grade: 'A+' },
        { subjectCode: '24UNI0101', subjectName: 'Communication Skills-I', credits: 3, grade: 'O' },
      ],
    },
    {
      student: student._id,
      semester: 2,
      academicYear: '2024–25',
      sgpa: 8.68,
      cgpa: 8.55,
      subjects: [
        { subjectCode: '24CSE0103', subjectName: 'Object-Oriented Programming with C++', credits: 4, grade: 'A+' },
        { subjectCode: '24MAT0102', subjectName: 'Linear Algebra & Differential Equations', credits: 4, grade: 'A' },
        { subjectCode: '24CSE0104', subjectName: 'Computer Organization & Architecture', credits: 4, grade: 'A+' },
        { subjectCode: '24ENV0101', subjectName: 'Environmental Sciences', credits: 2, grade: 'O' },
        { subjectCode: '24UNI0102', subjectName: 'Professional Ethics & Values', credits: 3, grade: 'A+' },
      ],
    },
    {
      student: student._id,
      semester: 3,
      academicYear: '2025–26',
      sgpa: 8.56,
      cgpa: 8.55,
      subjects: [
        { subjectCode: '24CSE0201', subjectName: 'Data Structures & Algorithms', credits: 4, grade: 'A+' },
        { subjectCode: '24CSE0202', subjectName: 'Discrete Mathematics', credits: 4, grade: 'A' },
        { subjectCode: '24CSE0203', subjectName: 'Operating Systems', credits: 4, grade: 'A+' },
        { subjectCode: '24CSE0204', subjectName: 'Front End Engineering-I', credits: 3, grade: 'A' },
        { subjectCode: '24UNI0201', subjectName: 'Aptitude & Reasoning Foundations', credits: 3, grade: 'A+' },
      ],
    },
    {
      student: student._id,
      semester: 4,
      academicYear: '2025–26',
      sgpa: 8.91,
      cgpa: 8.64,
      subjects: [
        { subjectCode: '24CSE0205', subjectName: 'Database Management Systems', credits: 4, grade: 'O' },
        { subjectCode: '24CSE0206', subjectName: 'Computer Networks', credits: 4, grade: 'A+' },
        { subjectCode: '24CSE0207', subjectName: 'Back End Engineering-I', credits: 4, grade: 'A+' },
        { subjectCode: '24CSE0208', subjectName: 'Software Engineering Principles', credits: 3, grade: 'A' },
        { subjectCode: '24UNI0202', subjectName: 'Art of Communication-I', credits: 3, grade: 'O' },
      ],
    },
  ]);

  console.log('Creating notifications...');
  await Notification.insertMany([
    {
      user: student._id,
      title: 'Practical Schedule Released',
      message: 'Mid-Term Practical evaluations for G2 (AFS) begin next week.',
      type: 'announcement',
      isRead: false,
      link: '/announcements',
    },
    {
      user: student._id,
      title: '24CSE0302 Assignment Graded (23/25)',
      message: 'Dr. Meera Khanna reviewed your Java Generics submission.',
      type: 'assignment',
      isRead: false,
      link: '/assignments',
    },
    {
      user: student._id,
      title: 'Attendance Alert: 24CSE0301',
      message: 'Your AI & ML attendance is 58.33%. Check your Attendance tab to see how many classes are needed to recover.',
      type: 'attendance',
      isRead: false,
      link: '/attendance',
    },
  ]);

  console.log('\nSeed completed successfully!');
  console.log('-------------------------------------------');
  console.log('Curriculum: Semester 5 | Class: G2 | Specialization: AFS (2026–27)');
  console.log('Subjects:   7 official subjects (24 credits)');
  console.log('Student:    aarav.verma@smartclassroom.edu / CSE2401 / Student@123');
  console.log('-------------------------------------------');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
