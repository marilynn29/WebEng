/**
 * contact.js - Contact Form Validation Module
 * Loaded on contact.html. Performs real-time & onSubmit form validations.
 */
import { showToast } from './app.js';

const form = document.getElementById('contact-form');
const nameInput = document.getElementById('contact-name');
const emailInput = document.getElementById('contact-email');
const messageInput = document.getElementById('contact-message');

document.addEventListener('DOMContentLoaded', () => {
  if (!form) return;
  
  // Real-time validation listeners
  nameInput.addEventListener('input', () => validateField(nameInput, val => val.length >= 2));
  emailInput.addEventListener('input', () => validateField(emailInput, val => validateEmail(val)));
  messageInput.addEventListener('input', () => validateField(messageInput, val => val.length >= 10));
  
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const isNameValid = validateField(nameInput, val => val.length >= 2);
    const isEmailValid = validateField(emailInput, val => validateEmail(val));
    const isMessageValid = validateField(messageInput, val => val.length >= 10);
    
    if (isNameValid && isEmailValid && isMessageValid) {
      // Save feedback submission to LocalStorage for Admin view
      const messages = JSON.parse(localStorage.getItem('vrb_contact_messages') || '[]');
      messages.push({
        id: Date.now(),
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
        message: messageInput.value.trim(),
        date: new Date().toLocaleDateString()
      });
      localStorage.setItem('vrb_contact_messages', JSON.stringify(messages));

      // Success submit simulation
      showToast('Message submitted successfully!', 'success');
      form.reset();
      
      // Reset classes
      [nameInput, emailInput, messageInput].forEach(input => {
        input.classList.remove('valid', 'invalid');
      });
    } else {
      showToast('Please correct the validation errors before submitting.', 'error');
    }
  });
});

function validateField(input, validationFn) {
  const value = input.value.trim();
  const isValid = validationFn(value);
  
  if (isValid) {
    input.classList.remove('invalid');
    input.classList.add('valid');
    return true;
  } else {
    input.classList.remove('valid');
    input.classList.add('invalid');
    return false;
  }
}

function validateEmail(email) {
  const re = /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-8]{1,3}\.[0-8]{1,3}\.[0-8]{1,3}\.[0-8]{1,3}\])|(([a-zA-Z\-0-8]+\.)+[a-zA-Z]{2,}))$/;
  return re.test(String(email).toLowerCase());
}
