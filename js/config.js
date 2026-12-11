export const STORAGE_KEY = 'studySync_v1_data';

export const SUPABASE_URL = 'https://enpbtfrsjtqwzcgwikey.supabase.co';
export const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_C-j3YzwqdBPYQN958alB-A_gVn4ZlTy';

export const GUEST_AVATAR_SVG =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>';

export const DEFAULT_SUBJECTS = [
  { id: 'subj-1', name: 'Data Structures & Algorithms', color: '#3b82f6', goalHoursWeek: 8 },
  { id: 'subj-2', name: 'Linear Algebra & Calculus', color: '#10b981', goalHoursWeek: 6 },
  { id: 'subj-3', name: 'Operating Systems', color: '#8b5cf6', goalHoursWeek: 6 },
  { id: 'subj-4', name: 'Full-Stack Web Engineering', color: '#f59e0b', goalHoursWeek: 5 },
  { id: 'subj-5', name: 'Electromagnetism & Physics', color: '#ec4899', goalHoursWeek: 4 },
];

export function generateSampleSchedule() {
  return [
    { id: 'sch-1', title: 'Trees & Graph Traversal Review', subjectId: 'subj-1', dayOfWeek: 1, startTime: '09:00', endTime: '10:30', notes: 'Solve 3 LeetCode problems on BFS/DFS' },
    { id: 'sch-2', title: 'Eigenvalues & Vector Spaces', subjectId: 'subj-2', dayOfWeek: 1, startTime: '11:00', endTime: '12:30', notes: 'Chapter 5 review exercises' },
    { id: 'sch-3', title: 'Process Scheduling & Threads', subjectId: 'subj-3', dayOfWeek: 1, startTime: '14:30', endTime: '16:00', notes: 'Read lecture slides on mutexes' },

    { id: 'sch-4', title: 'CSS Architecture & Flex/Grid', subjectId: 'subj-4', dayOfWeek: 2, startTime: '09:30', endTime: '11:30', notes: 'Build responsive landing page' },
    { id: 'sch-5', title: 'Gauss Law & Electric Flux', subjectId: 'subj-5', dayOfWeek: 2, startTime: '13:00', endTime: '14:30', notes: 'Review problem sheet 2' },
    { id: 'sch-6', title: 'Dynamic Programming Practice', subjectId: 'subj-1', dayOfWeek: 2, startTime: '16:00', endTime: '17:30', notes: 'Knapsack variations' },

    { id: 'sch-7', title: 'Linear Algebra Matrix Operations', subjectId: 'subj-2', dayOfWeek: 3, startTime: '09:00', endTime: '11:00', notes: 'Prepare for midterm quiz' },
    { id: 'sch-8', title: 'Virtual Memory & Page Tables', subjectId: 'subj-3', dayOfWeek: 3, startTime: '13:30', endTime: '15:30', notes: 'Lab 3 submission prep' },

    { id: 'sch-9', title: 'REST APIs & Client State', subjectId: 'subj-4', dayOfWeek: 4, startTime: '10:00', endTime: '12:00', notes: 'Fetch API and async/await' },
    { id: 'sch-10', title: 'Magnetic Fields & Biot-Savart', subjectId: 'subj-5', dayOfWeek: 4, startTime: '14:00', endTime: '15:30', notes: 'Derivations & formulas' },

    { id: 'sch-11', title: 'Algorithm Complexity & Big-O', subjectId: 'subj-1', dayOfWeek: 5, startTime: '09:30', endTime: '11:00', notes: 'Review sorting proofs' },
    { id: 'sch-12', title: 'Weekly Recap & Lab Coding', subjectId: 'subj-3', dayOfWeek: 5, startTime: '13:00', endTime: '15:00', notes: 'Review memory leaks & pointers' },

    { id: 'sch-13', title: 'Full Mock Test & Review', subjectId: 'subj-2', dayOfWeek: 6, startTime: '10:00', endTime: '12:30', notes: 'Timed exam practice' },
    { id: 'sch-14', title: 'Web Project Development', subjectId: 'subj-4', dayOfWeek: 6, startTime: '14:00', endTime: '16:30', notes: 'Final project milestone 1' },

    { id: 'sch-15', title: 'Physics Problem Set Review', subjectId: 'subj-5', dayOfWeek: 0, startTime: '11:00', endTime: '12:30', notes: 'Self test and formula sheet creation' },
    { id: 'sch-16', title: 'Next Week Planning & Spaced Repetition', subjectId: 'subj-1', dayOfWeek: 0, startTime: '15:00', endTime: '16:30', notes: 'Flashcards and active recall' },
  ];
}

export function generateSampleTasks() {
  const today = new Date();
  const formatDateOffset = (days) => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    return d.toISOString().split('T')[0];
  };

  return [
    { id: 'task-1', title: 'Calculus Midterm Examination', subjectId: 'subj-2', dueDate: formatDateOffset(2), priority: 'high', type: 'exam', completed: false },
    { id: 'task-2', title: 'OS Lab 2: Multi-threading with Pthreads', subjectId: 'subj-3', dueDate: formatDateOffset(4), priority: 'high', type: 'assignment', completed: false },
    { id: 'task-3', title: 'LeetCode 5 Problems on Binary Search', subjectId: 'subj-1', dueDate: formatDateOffset(1), priority: 'medium', type: 'assignment', completed: false },
    { id: 'task-4', title: 'Physics Quiz on Gauss & Coulomb Law', subjectId: 'subj-5', dueDate: formatDateOffset(6), priority: 'medium', type: 'exam', completed: false },
    { id: 'task-5', title: 'Read Frontend State Management Chapter', subjectId: 'subj-4', dueDate: formatDateOffset(8), priority: 'low', type: 'reading', completed: false },
  ];
}

export function generateSampleLogs() {
  const logs = [];
  const today = new Date();

  for (let i = 0; i < 4; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];

    logs.push({
      id: 'log-' + Math.random().toString(36).substr(2, 9),
      subjectId: 'subj-1',
      durationMinutes: 50,
      timestamp: d.getTime() - 7200000,
      dateStr,
    });
    logs.push({
      id: 'log-' + Math.random().toString(36).substr(2, 9),
      subjectId: 'subj-2',
      durationMinutes: 45,
      timestamp: d.getTime() - 3600000,
      dateStr,
    });
  }
  return logs;
}
