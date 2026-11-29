'use strict';

const quiz = document.querySelector('#mission-quiz');
const result = document.querySelector('#quiz-result');
const missionHeading = document.querySelector('#mission-heading');
const timeCue = document.querySelector('#time-cue');
const checklist = document.querySelectorAll('.checklist input');

const missions = {
  move: {
    1: 'Take a 1 minute walk.',
    5: 'Take a 5 minute walk.',
    10: 'Take a 10 minute walk.',
  },
  read: {
    1: 'Read one page of a book.',
    5: 'Read a book for 5 minutes.',
    10: 'Read a book for 10 minutes.',
  },
  calm: {
    1: 'Sit and breathe slowly for 1 minute.',
    5: 'Sit and breathe slowly for 5 minutes.',
    10: 'Sit quietly and notice your breath for 10 minutes.',
  },
};

const cues = {
  morning: 'Do it after your first glass of water in the morning.',
  midday: 'Do it when your lunch break starts.',
  evening: 'Do it after you brush your teeth in the evening.',
};

quiz.addEventListener('submit', (event) => {
  event.preventDefault();
  const answers = new FormData(quiz);
  const mission = missions[answers.get('goal')][answers.get('minutes')];
  const cue = cues[answers.get('cue')];

  if (missionHeading.textContent !== mission || timeCue.textContent !== cue) {
    checklist.forEach((day) => { day.checked = false; });
  }

  missionHeading.textContent = mission;
  timeCue.textContent = cue;
  quiz.hidden = true;
  result.hidden = false;
  missionHeading.focus();
});

document.querySelector('#edit-answers').addEventListener('click', () => {
  result.hidden = true;
  quiz.hidden = false;
  quiz.querySelector('input:checked').focus();
});

document.querySelector('#print-plan').addEventListener('click', () => window.print());
quiz.hidden = false;
