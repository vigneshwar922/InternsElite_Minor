document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const form = document.getElementById('todo-form');
    const input = document.getElementById('todo-input');
    const priorityInput = document.getElementById('todo-priority');
    const tagInput = document.getElementById('todo-tag');
    const todoList = document.getElementById('todo-list');
    const emptyState = document.getElementById('empty-state');
    const dateDisplay = document.getElementById('date-display');
    const datePicker = document.getElementById('date-picker');
    const prevDayBtn = document.getElementById('prev-day');
    const nextDayBtn = document.getElementById('next-day');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const tasksCount = document.getElementById('tasks-count');
    const clearCompletedBtn = document.getElementById('clear-completed');

    // State
    let tasks = JSON.parse(localStorage.getItem('zenTasks')) || [];
    let currentFilter = 'all';

    // Formatting date to YYYY-MM-DD in local time
    function formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    let currentDateObj = new Date();
    // Default to today
    let selectedDate = formatDate(currentDateObj);

    // Migrate legacy tasks without dates, priority, or tags
    let needsSave = false;
    const todayStr = formatDate(new Date());
    tasks = tasks.map(task => {
        let updatedTask = { ...task };
        if (!updatedTask.date) {
            updatedTask.date = todayStr;
            needsSave = true;
        }
        if (!updatedTask.priority) {
            updatedTask.priority = 'low';
            needsSave = true;
        }
        if (updatedTask.tag === undefined) {
            updatedTask.tag = '';
            needsSave = true;
        }
        return updatedTask;
    });
    if (needsSave) saveTasks();

    // Set Date
    function updateDateDisplay() {
        const todayStr = formatDate(new Date());
        
        let displayStr = '';
        if (selectedDate === todayStr) {
            displayStr = 'Today';
        } else {
            // Parse local date strictly without timezone shift issues
            const parts = selectedDate.split('-');
            const d = new Date(parts[0], parts[1] - 1, parts[2]);
            
            // Check if it's tomorrow or yesterday
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            
            if (selectedDate === formatDate(tomorrow)) {
                displayStr = 'Tomorrow';
            } else if (selectedDate === formatDate(yesterday)) {
                displayStr = 'Yesterday';
            } else {
                const options = { weekday: 'short', month: 'long', day: 'numeric' };
                displayStr = d.toLocaleDateString('en-US', options);
            }
        }
        
        dateDisplay.textContent = displayStr;
        datePicker.value = selectedDate;
    }

    updateDateDisplay();

    // Initial Render
    renderTasks();

    // Event Listeners
    form.addEventListener('submit', addTask);
    todoList.addEventListener('click', handleTaskAction);
    clearCompletedBtn.addEventListener('click', clearCompleted);
    
    prevDayBtn.addEventListener('click', () => {
        const parts = selectedDate.split('-');
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        d.setDate(d.getDate() - 1);
        selectedDate = formatDate(d);
        updateDateDisplay();
        renderTasks();
    });

    nextDayBtn.addEventListener('click', () => {
        const parts = selectedDate.split('-');
        const d = new Date(parts[0], parts[1] - 1, parts[2]);
        d.setDate(d.getDate() + 1);
        selectedDate = formatDate(d);
        updateDateDisplay();
        renderTasks();
    });

    datePicker.addEventListener('change', (e) => {
        if (e.target.value) {
            selectedDate = e.target.value;
            updateDateDisplay();
            renderTasks();
        }
    });

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update active styling
            filterBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Set filter & render
            currentFilter = btn.dataset.filter;
            renderTasks();
        });
    });

    // Functions
    function addTask(e) {
        e.preventDefault();
        
        const text = input.value.trim();
        if (!text) return;

        const priority = priorityInput.value;
        const tag = tagInput.value.trim();
        
        const newTask = {
            id: Date.now().toString(),
            text,
            completed: false,
            date: selectedDate,
            priority,
            tag
        };
        
        tasks.push(newTask);
        saveTasks();
        
        // Reset inputs
        input.value = '';
        priorityInput.value = 'low';
        tagInput.value = '';
        
        // If current filter is completed, switch to 'all' to see the newly added task
        if (currentFilter === 'completed') {
            document.querySelector('[data-filter="all"]').click();
        } else {
            renderTasks();
        }
    }

    function handleTaskAction(e) {
        const item = e.target.closest('.todo-item');
        if (!item) return;
        
        const id = item.dataset.id;
        
        // Delete Action
        if (e.target.closest('.delete-btn')) {
            item.classList.add('fadeOut');
            setTimeout(() => {
                tasks = tasks.filter(task => task.id !== id);
                saveTasks();
                renderTasks();
            }, 300); // Wait for transition to finish
            return;
        }
        
        // Toggle Complete Action (clicking the content area / checkbox)
        if (e.target.closest('.todo-content')) {
            tasks = tasks.map(task => 
                task.id === id ? { ...task, completed: !task.completed } : task
            );
            saveTasks();
            
            // Re-render
            if (currentFilter !== 'all') {
                // To allow user to see the strike-through before it disappears
                setTimeout(renderTasks, 300);
            } else {
                renderTasks();
            }
        }
    }
    
    function clearCompleted() {
        tasks = tasks.filter(task => !(task.completed && task.date === selectedDate));
        saveTasks();
        renderTasks();
    }

    function saveTasks() {
        localStorage.setItem('zenTasks', JSON.stringify(tasks));
    }

    function renderTasks() {
        // Apply Filter
        let currentDayTasks = tasks.filter(task => task.date === selectedDate);
        let filteredTasks = currentDayTasks;
        
        if (currentFilter === 'active') {
            filteredTasks = currentDayTasks.filter(task => !task.completed);
        } else if (currentFilter === 'completed') {
            filteredTasks = currentDayTasks.filter(task => task.completed);
        }

        // Render Empty State
        if (filteredTasks.length === 0) {
            todoList.innerHTML = '';
            emptyState.classList.remove('hidden');
            
            const p = emptyState.querySelector('p');
            const span = emptyState.querySelector('span');
            const icon = emptyState.querySelector('.empty-icon i');
            
            if (currentDayTasks.length === 0) {
                p.textContent = "No tasks for this day.";
                span.textContent = "Enjoy your time!";
                icon.className = "fas fa-calendar-check";
            } else if (currentFilter === 'active') {
                p.textContent = "No active tasks.";
                span.textContent = "Great job!";
                icon.className = "fas fa-leaf";
            } else if (currentFilter === 'completed') {
                p.textContent = "No completed tasks yet.";
                span.textContent = "Time to get things done!";
                icon.className = "fas fa-clock";
            }
        } else {
            emptyState.classList.add('hidden');
            
            todoList.innerHTML = filteredTasks.map(task => {
                const tagHtml = task.tag ? `<span class="tag-badge"><i class="fas fa-tag" style="margin-right: 4px;"></i>${escapeHTML(task.tag)}</span>` : '';
                const priorityClass = `priority-${task.priority}`;
                const priorityText = task.priority.charAt(0).toUpperCase() + task.priority.slice(1);
                
                return `
                <li class="todo-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
                    <div class="todo-content">
                        <div class="checkbox"></div>
                        <div style="flex: 1; min-width: 0;">
                            <span class="todo-text">${escapeHTML(task.text)}</span>
                            <div class="todo-meta">
                                <span class="priority-indicator ${priorityClass}">
                                    <i class="fas ${task.priority === 'high' ? 'fa-fire' : task.priority === 'medium' ? 'fa-arrow-up' : 'fa-arrow-down'}"></i>
                                    ${priorityText}
                                </span>
                                ${tagHtml}
                            </div>
                        </div>
                    </div>
                    <button class="delete-btn" aria-label="Delete task">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                </li>
            `}).join('');
        }

        updateFooter();
    }
    
    function updateFooter() {
        const currentDayTasks = tasks.filter(task => task.date === selectedDate);
        const activeTasksCount = currentDayTasks.filter(task => !task.completed).length;
        tasksCount.textContent = `${activeTasksCount} item${activeTasksCount !== 1 ? 's' : ''} left`;
        
        const hasCompletedTasks = currentDayTasks.some(task => task.completed);
        if (hasCompletedTasks) {
            clearCompletedBtn.classList.remove('hidden');
        } else {
            clearCompletedBtn.classList.add('hidden');
        }
    }

    // XSS Prevention Utility
    function escapeHTML(str) {
        return str
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }
});
