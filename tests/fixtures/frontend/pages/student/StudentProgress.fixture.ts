/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/student/StudentProgress.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const degreeRequirements = {
  totalCredits: 130,
  completedCredits: 78,
  inProgressCredits: 15,
  categories: [
    {
      name: 'Core Computer Science',
      credits: { required: 60, completed: 45, inProgress: 9 },
      courses: [
        { code: 'CS101', name: 'Intro to Programming', credits: 3, status: 'completed', grade: 'A', semester: 'Fall 2022' },
        { code: 'CS201', name: 'Data Structures', credits: 3, status: 'completed', grade: 'B+', semester: 'Spring 2023' },
        { code: 'CS301', name: 'Algorithms', credits: 3, status: 'inprogress', grade: null, semester: 'Fall 2024' },
        { code: 'CS310', name: 'Operating Systems', credits: 3, status: 'inprogress', grade: null, semester: 'Fall 2024' },
        { code: 'CS401', name: 'Database Systems', credits: 3, status: 'completed', grade: 'A-', semester: 'Spring 2024' },
        { code: 'CS410', name: 'Computer Networks', credits: 3, status: 'remaining', grade: null, semester: null },
        { code: 'CS450', name: 'Software Engineering', credits: 3, status: 'remaining', grade: null, semester: null },
        { code: 'CS490', name: 'Senior Project I', credits: 3, status: 'remaining', grade: null, semester: null },
      ]
    },
    {
      name: 'Mathematics',
      credits: { required: 24, completed: 18, inProgress: 3 },
      courses: [
        { code: 'MATH101', name: 'Calculus I', credits: 3, status: 'completed', grade: 'A', semester: 'Fall 2022' },
        { code: 'MATH102', name: 'Calculus II', credits: 3, status: 'completed', grade: 'B', semester: 'Spring 2023' },
        { code: 'MATH201', name: 'Linear Algebra', credits: 3, status: 'completed', grade: 'A-', semester: 'Fall 2023' },
        { code: 'MATH210', name: 'Discrete Mathematics', credits: 3, status: 'completed', grade: 'B+', semester: 'Spring 2024' },
        { code: 'MATH301', name: 'Probability & Statistics', credits: 3, status: 'inprogress', grade: null, semester: 'Fall 2024' },
        { code: 'MATH350', name: 'Numerical Methods', credits: 3, status: 'remaining', grade: null, semester: null },
      ]
    },
    {
      name: 'General Education',
      credits: { required: 30, completed: 15, inProgress: 3 },
      courses: [
        { code: 'ENG101', name: 'Academic Writing', credits: 3, status: 'completed', grade: 'B+', semester: 'Fall 2022' },
        { code: 'ENG201', name: 'Technical Writing', credits: 3, status: 'completed', grade: 'A', semester: 'Spring 2023' },
        { code: 'PHY101', name: 'Physics I', credits: 3, status: 'completed', grade: 'B', semester: 'Fall 2022' },
        { code: 'PHY102', name: 'Physics II', credits: 3, status: 'completed', grade: 'B-', semester: 'Spring 2023' },
        { code: 'HUM201', name: 'Ethics in Technology', credits: 3, status: 'inprogress', grade: null, semester: 'Fall 2024' },
        { code: 'SOC101', name: 'Sociology', credits: 3, status: 'remaining', grade: null, semester: null },
        { code: 'PHI201', name: 'Logic & Critical Thinking', credits: 3, status: 'remaining', grade: null, semester: null },
      ]
    },
    {
      name: 'Electives',
      credits: { required: 16, completed: 0, inProgress: 0 },
      courses: [
        { code: 'CS470', name: 'Machine Learning', credits: 3, status: 'remaining', grade: null, semester: null },
        { code: 'CS480', name: 'Computer Vision', credits: 3, status: 'remaining', grade: null, semester: null },
        { code: 'CS460', name: 'Cybersecurity', credits: 3, status: 'remaining', grade: null, semester: null },
        { code: 'CS455', name: 'Mobile App Development', credits: 3, status: 'remaining', grade: null, semester: null },
      ]
    }
  ]
};

export const semesterGPAs = [
  { semester: 'Fall 22', gpa: 3.2 },
  { semester: 'Spr 23', gpa: 3.0 },
  { semester: 'Fall 23', gpa: 3.4 },
  { semester: 'Spr 24', gpa: 3.1 },
  { semester: 'Fall 24', gpa: 3.3 },
];

export const skillRadar = [
  { skill: 'Programming', score: 85 },
  { skill: 'Math', score: 72 },
  { skill: 'Communication', score: 68 },
  { skill: 'Problem Solving', score: 80 },
  { skill: 'Teamwork', score: 75 },
  { skill: 'Research', score: 65 },
];

