// Task Manager — Glassmorphism
const form = document.getElementById('task-form');
const input = document.getElementById('task-input');
const dueInput = document.getElementById('due-input');
const prioritySelect = document.getElementById('priority-select');
const taskList = document.getElementById('task-list');
const countSpan = document.getElementById('task-count');
const filterBtns = document.querySelectorAll('.filter-btn');
const searchInput = document.getElementById('search-input');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const importFile = document.getElementById('import-file');
const clearCompletedBtn = document.getElementById('clear-completed');

let tasks = [];
let currentFilter = 'all';

// Utilities
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);

function save(){
  localStorage.setItem('tm_tasks_v1', JSON.stringify(tasks));
}

function load(){
  const raw = localStorage.getItem('tm_tasks_v1');
  if(raw){
    try{
      tasks = JSON.parse(raw);
    }catch(e){
      tasks = [];
    }
  }else tasks = [];
}

function formatDue(d){
  if(!d) return '';
  try{
    const dt = new Date(d);
    return dt.toLocaleDateString();
  }catch(e){return d}
}

function render(){
  taskList.innerHTML = '';
  const q = searchInput.value.trim().toLowerCase();
  const filtered = tasks.filter(t => {
    if(currentFilter === 'active') if(t.completed) return false;
    if(currentFilter === 'completed') if(!t.completed) return false;
    if(q){
      return (t.title.toLowerCase().includes(q) || (t.priority||'').toLowerCase().includes(q));
    }
    return true;
  }).sort((a,b) => {
    // incomplete first, then by priority (high first), then due date
    if(a.completed !== b.completed) return a.completed ? 1 : -1;
    const pr = {high:0, medium:1, low:2};
    if(pr[a.priority] !== pr[b.priority]) return pr[a.priority] - pr[b.priority];
    if(a.due && b.due) return new Date(a.due) - new Date(b.due);
    if(a.due) return -1;
    return 0;
  });

  for(const t of filtered){
    const tpl = document.getElementById('task-template');
    const item = tpl.content.cloneNode(true);
    const li = item.querySelector('li');
    li.dataset.id = t.id;
    const checkbox = li.querySelector('.toggle-complete');
    const title = li.querySelector('.task-title');
    const due = li.querySelector('.task-due');
    const pr = li.querySelector('.task-priority');
    const editBtn = li.querySelector('.edit-btn');
    const delBtn = li.querySelector('.delete-btn');

    checkbox.checked = !!t.completed;
    title.textContent = t.title;
    due.textContent = t.due ? 'Due: ' + formatDue(t.due) : '';
    pr.textContent = t.priority ? t.priority.toUpperCase() : '';

    if(t.completed) li.classList.add('completed');

    // events
    checkbox.addEventListener('change', () => {
      t.completed = checkbox.checked;
      save();
      render();
    });

    delBtn.addEventListener('click', () => {
      tasks = tasks.filter(x => x.id !== t.id);
      save();
      render();
    });

    editBtn.addEventListener('click', () => {
      const newTitle = prompt('Edit task title', t.title);
      if(newTitle !== null){
        t.title = newTitle.trim() || t.title;
        save();
        render();
      }
    });

    // double click to edit inline
    title.addEventListener('dblclick', () => {
      const inputEl = document.createElement('input');
      inputEl.type = 'text';
      inputEl.value = t.title;
      inputEl.className = 'inline-edit';
      inputEl.style.width = '100%';
      title.replaceWith(inputEl);
      inputEl.focus();
      inputEl.select();
      inputEl.addEventListener('blur', () => {
        t.title = inputEl.value.trim() || t.title;
        save();
        render();
      });
      inputEl.addEventListener('keydown', (e) => {
        if(e.key === 'Enter') inputEl.blur();
        if(e.key === 'Escape') render();
      });
    });

    taskList.appendChild(li);
  }

  countSpan.textContent = tasks.length + (tasks.length === 1 ? ' task' : ' tasks');
}

// Handlers
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = input.value.trim();
  if(!val) return;
  const newTask = {
    id: uid(),
    title: val,
    due: dueInput.value || '',
    priority: prioritySelect.value || 'medium',
    completed: false,
    createdAt: new Date().toISOString()
  };
  tasks.push(newTask);
  input.value = '';
  dueInput.value = '';
  prioritySelect.value = 'medium';
  save();
  render();
});

filterBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    filterBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentFilter = btn.dataset.filter;
    render();
  });
});

searchInput.addEventListener('input', () => render());

exportBtn.addEventListener('click', () => {
  const dataStr = JSON.stringify(tasks, null, 2);
  const blob = new Blob([dataStr], {type: 'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'tasks_export.json';
  a.click();
  URL.revokeObjectURL(url);
});

importBtn.addEventListener('click', () => importFile.click());
importFile.addEventListener('change', (e) => {
  const f = e.target.files[0];
  if(!f) return;
  const reader = new FileReader();
  reader.onload = () => {
    try{
      const data = JSON.parse(reader.result);
      if(Array.isArray(data)){
        tasks = data;
        save();
        render();
        alert('Imported ' + data.length + ' tasks');
      }else alert('Invalid JSON');
    }catch(err){ alert('Failed to parse JSON') }
  };
  reader.readAsText(f);
});

clearCompletedBtn.addEventListener('click', () => {
  if(!confirm('Clear all completed tasks?')) return;
  tasks = tasks.filter(t => !t.completed);
  save();
  render();
});

// Initial load
load();
render();
