const output = document.querySelector('#output');

document.querySelector('#login').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const response = await fetch('/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(Object.fromEntries(form)),
  });
  const body = await response.json();
  if (body.token) localStorage.setItem('token', body.token);
  output.textContent = JSON.stringify(body, null, 2);
});

document.querySelector('#logout')?.addEventListener('click', () => {
  localStorage.removeItem('token');
});
