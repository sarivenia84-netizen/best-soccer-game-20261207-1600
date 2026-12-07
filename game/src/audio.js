// Meadow Derby — audio.js
// WebAudio crowd bed, whistles, roars, kick thump, mute

import { FIELD } from './config.js';
export const AudioContext = window.AudioContext || window.webkitAudioContext;
export const FIELD = FIELD;

// Global state
let audioContext = null;
let isMuted = false;
let gainNode = null;

// Initialize audio context on first user interaction
function initAudio() {
  try {
    audioContext = new AudioContext();
    gainNode = audioContext.createGain();
    gainNode.gain.value = isMuted ? 0 : 0.4;
    gainNode.connect(audioContext.destination);
    return true;
  } catch (e) {
    console.warn('WebAudio not supported');
    return false;
  }
}

// Generate a whistle tone
function createWhistle(frequency, duration, volume = 1.0) {
  if (!audioContext) initAudio();
  
  if (isMuted || !audioContext) return null;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.frequency.value = frequency;
  oscillator.type = 'sine';

  gain.gain.value = volume * gainNode.gain.value;

  oscillator.connect(gain);
  gain.connect(gainNode);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
  
  return { oscillator, gain };
}

// Generate crowd roar
function createRoar(duration, volume = 1.0) {
  if (!audioContext) initAudio();
  
  if (isMuted || !audioContext) return null;

  // Multiple oscillators for rich noise
  const numberOfOscillators = 4;
  const oscillatorNodes = [];
  
  for (let i = 0; i < numberOfOscillators; i++) {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    // Random frequency in low-mid range for roar
    oscillator.frequency.value = 200 + Math.random() * 400;
    oscillator.type = 'triangle';
    
    const gainValue = volume * (0.5 + Math.random() * 0.5) * gainNode.gain.value;
    gainNode.gain.value = gainValue;
    
    oscillator.connect(gainNode);
    gainNode.connect(gainNode.context.destination);
    // We'll connect through the master gain later
    oscillatorNodes.push({ oscillator, gainNode });
  }
  
  // Start all oscillators
  oscillatorNodes.forEach(n => n.oscillator.start());
  
  // Stop after duration
  setTimeout(() => {
    oscillatorNodes.forEach(n => n.oscillator.stop());
  }, duration * 1000);
  
  return { oscillatorNodes };
}

// Generate kick thump
function createKickThump(volume = 1.0) {
  if (!audioContext) initAudio();
  
  if (isMuted || !audioContext) return null;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.frequency.value = 120; // Low thump
  oscillator.type = 'sine';

  gain.gain.value = volume * gainNode.gain.value * 0.8;

  oscillator.connect(gain);
  gain.connect(gainNode);

  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.1);
  
  return { oscillator, gain };
}

// Looping crowd bed
let crowdLoop = null;
export function startCrowdBed() {
  if (!audioContext) initAudio();
  
  if (isMuted || !audioContext) return;

  // Create a periodic noise burst for crowd ambience
  setInterval(() => {
    if (isMuted) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    oscillator.frequency.value = 100 + Math.random() * 200;
    oscillator.type = 'noise';
    gain.gain.value = 0.1 * gainNode.gain.value;
    
    oscillator.connect(gain);
    gain.connect(gainNode);
    oscillator.start();
    
    // Auto-stop after short burst
    oscillator.stop(audioContext.currentTime + 0.1);
  }, 200); // Every 200ms
}

export function stopCrowdBed() {
  // Crowd bed is periodic, just let it continue at low volume
}

// That's all for audio.js - exports are above