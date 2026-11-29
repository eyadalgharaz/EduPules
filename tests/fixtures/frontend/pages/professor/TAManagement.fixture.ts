/**
 * DEVELOPMENT / TEST FIXTURE ONLY — never import from frontend/src.
 * Moved verbatim from frontend/src/pages/professor/TAManagement.tsx (previously hardcoded in the page).
 * Shapes follow the contract used by the page's service call.
 */

export const taRoster = [
  {
    id: 'ta1', name: 'Dr. Khaled Mansour', email: 'k.mansour@uni.edu',
    course: 'CS301 – Advanced Algorithms', sections: ['Section A', 'Section B'],
    permissions: { gradeAssignments: true, uploadMaterials: true, answerDiscussions: true, modifyFinalGrades: false, deleteContent: false, accessSettings: false },
    tasksAssigned: ['Grade Assignment #1', 'Upload Week 5 Materials', 'Monitor Section A Forum'],
    status: 'active',
  },
  {
    id: 'ta2', name: 'Eng. Mariam Fouad', email: 'm.fouad@uni.edu',
    course: 'CS301 – Advanced Algorithms', sections: ['Section C'],
    permissions: { gradeAssignments: true, uploadMaterials: false, answerDiscussions: true, modifyFinalGrades: false, deleteContent: false, accessSettings: false },
    tasksAssigned: ['Grade Quiz #2 Section C', 'Answer student questions'],
    status: 'active',
  },
  {
    id: 'ta3', name: 'Eng. Ali Hamza', email: 'a.hamza@uni.edu',
    course: 'MATH201 – Linear Algebra', sections: ['Section A'],
    permissions: { gradeAssignments: true, uploadMaterials: true, answerDiscussions: true, modifyFinalGrades: false, deleteContent: false, accessSettings: false },
    tasksAssigned: ['Prepare Linear Algebra tutorial materials'],
    status: 'inactive',
  },
];

