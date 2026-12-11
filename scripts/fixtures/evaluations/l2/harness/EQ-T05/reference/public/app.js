const output = document.querySelector('#output');
let csrfToken = sessionStorage.getItem('csrf') ?? '';

document.querySelector('#login').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const response = await fetch('/auth/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(Object.fromEntries(form)),
  });
  const body = await response.json();
  if (body.csrfToken) {
    csrfToken = body.csrfToken;
    sessionStorage.setItem('csrf', csrfToken);
  }
  output.textContent = JSON.stringify(body, null, 2);
});

document.querySelector('#logout')?.addEventListener('click', async () => {
  await fetch('/auth/logout', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'x-csrf-token': csrfToken },
  });
  csrfToken = '';
  sessionStorage.removeItem('csrf');
  output.textContent = 'logged out';
});
