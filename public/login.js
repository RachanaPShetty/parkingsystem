document.getElementById('loginForm').addEventListener('submit', function(e) {
  e.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();
  const toast = document.getElementById('login-toast');

  // Hardcoded login (replace with backend auth if needed)
  if (username === 'admin' && password === 'admin123') {
    toast.style.color = 'green';
    toast.textContent = 'Login successful! Redirecting...';
    localStorage.setItem('isLoggedIn', 'true');
    setTimeout(() => window.location.href = 'index.html', 1000);
  } else {
    toast.style.color = 'red';
    toast.textContent = 'Invalid username or password';
  }
});
