
"use strict";

window.R1StatsConfig = { appName: 'Yoga Sequences', appIcon: '🧘‍♀️' };

const S = {
  screen: 'home',
  sequenceIndex: 0,
  poseIndex: 0,
  timer: null,
};

const sequences = [
  {
    name: 'Sun Salutation',
    poses: [
      { name: 'Mountain Pose', hold: 5 },
      { name: 'Warrior I', hold: 4 },
      { name: 'Tree Pose', hold: 6 },
    ],
  },
  {
    name: 'Energizer',
    poses: [
      { name: 'Downward-Facing Dog', hold: 3 },
      { name: 'Plank', hold: 5 },
      { name: 'Upward-Facing Dog', hold: 4 },
    ],
  },
  {
    name: 'Wind Down',
    poses: [
      { name: 'Child\'s Pose', hold: 7 },
      { name: 'Seated Forward Bend', hold: 6 },
      { name: 'Corpse Pose', hold: 8 },
    ],
  },
];

const $ = (id) => document.getElementById(id);

function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $(`screen-${name}`).classList.add('active');
  S.screen = name;
}

function led(color) {
  try { window.led(color); } catch (_) {}
}

function speak(text) {
  try { CreationAudioHandler.postMessage({ type: 'speak', text }); } catch (_) {}
}

function updateDisplay() {
  const sequence = sequences[S.sequenceIndex];
  const pose = sequence.poses[S.poseIndex];
  $('sequence-badge').textContent = sequence.name;
  $('pose-display').textContent = pose.name;
  $('hold-display').textContent = `${pose.hold}s`;
}

async function saveSequenceState() {
  try {
    await R1.storageSet('yoga_sequence_state', { sequenceIndex: S.sequenceIndex, poseIndex: S.poseIndex });
  } catch (_) {}
}

async function loadSequenceState() {
  try {
    const state = await R1.storageGet('yoga_sequence_state');
    if (state) {
      S.sequenceIndex = state.sequenceIndex || 0;
      S.poseIndex = state.poseIndex || 0;
      updateDisplay();
    }
  } catch (_) {}
}

function startTimer(duration) {
  S.timer = setTimeout(() => {
    nextPose();
  }, duration * 1000);
}

function stopTimer() {
  if (S.timer) {
    clearTimeout(S.timer);
    S.timer = null;
  }
}

function nextPose() {
  const sequence = sequences[S.sequenceIndex];
  S.poseIndex = (S.poseIndex + 1) % sequence.poses.length;
  updateDisplay();
  startTimer(sequence.poses[S.poseIndex].hold);
  speak(`Next pose: ${sequence.poses[S.poseIndex].name}`);
}

window.addEventListener('sideClick', () => {
  if (S.screen === 'home') {
    showScreen('sequence');
    speak('Select a sequence.');
  } else if (S.screen === 'sequence') {
    nextPose();
  }
});

window.addEventListener('scrollUp', () => {
  if (S.screen === 'sequence') {
    S.sequenceIndex = Math.max(0, S.sequenceIndex - 1);
    S.poseIndex = 0;
    updateDisplay();
    speak(sequences[S.sequenceIndex].name);
  }
});

window.addEventListener('scrollDown', () => {
  if (S.screen === 'sequence') {
    S.sequenceIndex = Math.min(sequences.length - 1, S.sequenceIndex + 1);
    S.poseIndex = 0;
    updateDisplay();
    speak(sequences[S.sequenceIndex].name);
  }
});

window.addEventListener('longPressStart', () => {
  if (S.screen === 'sequence') {
    S.sequenceIndex = 0;
    S.poseIndex = 0;
    updateDisplay();
    speak('Sequence reset');
  }
});

led('off');
speak('Yoga Sequences ready. Scroll to select a sequence.');
loadSequenceState();
