// Supabase configuration - these will need to be set as environment variables
const SUPABASE_URL = window.location.hostname === 'localhost'
    ? 'YOUR_SUPABASE_URL'
    : 'YOUR_SUPABASE_URL';
const SUPABASE_ANON_KEY = window.location.hostname === 'localhost'
    ? 'YOUR_SUPABASE_ANON_KEY'
    : 'YOUR_SUPABASE_ANON_KEY';

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// State
let currentUser = null;
let currentList = null;
let lists = [];
let items = [];

// DOM Elements
const authSection = document.getElementById('auth-section');
const mainSection = document.getElementById('main-section');
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const authError = document.getElementById('auth-error');
const logoutBtn = document.getElementById('logout-btn');
const userEmail = document.getElementById('user-email');
const addListBtn = document.getElementById('add-list-btn');
const listsContainer = document.getElementById('lists-container');
const noListSelected = document.getElementById('no-list-selected');
const listContent = document.getElementById('list-content');
const listTitle = document.getElementById('list-title');
const deleteListBtn = document.getElementById('delete-list-btn');
const addItemForm = document.getElementById('add-item-form');
const itemsContainer = document.getElementById('items-container');

// Initialize app
async function init() {
    // Check for existing session
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
        currentUser = session.user;
        showMainApp();
        await loadLists();
    } else {
        showAuth();
    }

    // Listen for auth state changes
    supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN') {
            currentUser = session.user;
            showMainApp();
            loadLists();
        } else if (event === 'SIGNED_OUT') {
            currentUser = null;
            showAuth();
        }
    });
}

// Auth Functions
function showAuth() {
    authSection.classList.remove('hidden');
    mainSection.classList.add('hidden');
}

function showMainApp() {
    authSection.classList.add('hidden');
    mainSection.classList.remove('hidden');
    userEmail.textContent = currentUser.email;
}

// Auth tab switching
document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const targetTab = tab.dataset.tab;

        document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.auth-form').forEach(f => f.classList.remove('active'));

        tab.classList.add('active');
        document.getElementById(`${targetTab}-form`).classList.add('active');
        authError.textContent = '';
    });
});

// Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.textContent = '';

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
        authError.textContent = error.message;
    }
});

// Signup
signupForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.textContent = '';

    const email = document.getElementById('signup-email').value;
    const password = document.getElementById('signup-password').value;

    const { error } = await supabase.auth.signUp({ email, password });

    if (error) {
        authError.textContent = error.message;
    } else {
        authError.style.color = 'green';
        authError.textContent = 'Check your email for confirmation link!';
    }
});

// Logout
logoutBtn.addEventListener('click', async () => {
    await supabase.auth.signOut();
});

// Lists Functions
async function loadLists() {
    const { data, error } = await supabase
        .from('lists')
        .select('*')
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error loading lists:', error);
        return;
    }

    lists = data || [];
    renderLists();
}

function renderLists() {
    listsContainer.innerHTML = '';

    lists.forEach(list => {
        const li = document.createElement('li');
        li.className = 'list-item';
        if (currentList && currentList.id === list.id) {
            li.classList.add('active');
        }

        li.innerHTML = `
            <div class="list-item-name">${list.name}</div>
            <div class="list-item-count">${list.item_count || 0} items</div>
        `;

        li.addEventListener('click', () => selectList(list));
        listsContainer.appendChild(li);
    });
}

async function selectList(list) {
    currentList = list;
    renderLists();
    noListSelected.classList.add('hidden');
    listContent.classList.remove('hidden');
    listTitle.value = list.name;
    await loadItems();
}

addListBtn.addEventListener('click', async () => {
    const name = prompt('Enter list name:');
    if (!name) return;

    const { data, error } = await supabase
        .from('lists')
        .insert([{ name, user_id: currentUser.id }])
        .select()
        .single();

    if (error) {
        alert('Error creating list: ' + error.message);
        return;
    }

    lists.unshift(data);
    renderLists();
    selectList(data);
});

listTitle.addEventListener('blur', async () => {
    if (!currentList || listTitle.value === currentList.name) return;

    const { error } = await supabase
        .from('lists')
        .update({ name: listTitle.value })
        .eq('id', currentList.id);

    if (error) {
        alert('Error updating list: ' + error.message);
        listTitle.value = currentList.name;
        return;
    }

    currentList.name = listTitle.value;
    renderLists();
});

deleteListBtn.addEventListener('click', async () => {
    if (!currentList) return;
    if (!confirm('Are you sure you want to delete this list?')) return;

    const { error } = await supabase
        .from('lists')
        .delete()
        .eq('id', currentList.id);

    if (error) {
        alert('Error deleting list: ' + error.message);
        return;
    }

    lists = lists.filter(l => l.id !== currentList.id);
    currentList = null;
    renderLists();
    listContent.classList.add('hidden');
    noListSelected.classList.remove('hidden');
});

// Items Functions
async function loadItems() {
    if (!currentList) return;

    const { data, error } = await supabase
        .from('items')
        .select('*')
        .eq('list_id', currentList.id)
        .order('completed', { ascending: true })
        .order('created_at', { ascending: false });

    if (error) {
        console.error('Error loading items:', error);
        return;
    }

    items = data || [];
    renderItems();
    updateListItemCount();
}

function renderItems() {
    itemsContainer.innerHTML = '';

    if (items.length === 0) {
        itemsContainer.innerHTML = '<p style="text-align: center; color: var(--text-secondary);">No items yet. Add your first item above!</p>';
        return;
    }

    items.forEach(item => {
        const div = document.createElement('div');
        div.className = 'item';
        if (item.completed) {
            div.classList.add('completed');
        }

        const metaParts = [];
        if (item.quantity) metaParts.push(`<span>Qty: ${item.quantity}</span>`);
        if (item.category) metaParts.push(`<span>Category: ${item.category}</span>`);
        if (item.notes) metaParts.push(`<span>Notes: ${item.notes}</span>`);

        div.innerHTML = `
            <input type="checkbox" class="item-checkbox" ${item.completed ? 'checked' : ''}>
            <div class="item-details">
                <div class="item-name">${item.name}</div>
                ${metaParts.length > 0 ? `<div class="item-meta">${metaParts.join('')}</div>` : ''}
            </div>
            <div class="item-actions">
                <button class="btn btn-danger btn-small delete-item-btn">Delete</button>
            </div>
        `;

        const checkbox = div.querySelector('.item-checkbox');
        checkbox.addEventListener('change', () => toggleItem(item));

        const deleteBtn = div.querySelector('.delete-item-btn');
        deleteBtn.addEventListener('click', () => deleteItem(item));

        itemsContainer.appendChild(div);
    });
}

addItemForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentList) return;

    const name = document.getElementById('item-name').value;
    const quantity = document.getElementById('item-quantity').value;
    const category = document.getElementById('item-category').value;
    const notes = document.getElementById('item-notes').value;

    const { data, error } = await supabase
        .from('items')
        .insert([{
            list_id: currentList.id,
            name,
            quantity: quantity || null,
            category: category || null,
            notes: notes || null,
            completed: false
        }])
        .select()
        .single();

    if (error) {
        alert('Error adding item: ' + error.message);
        return;
    }

    items.unshift(data);
    renderItems();
    updateListItemCount();
    addItemForm.reset();
});

async function toggleItem(item) {
    const { error } = await supabase
        .from('items')
        .update({ completed: !item.completed })
        .eq('id', item.id);

    if (error) {
        alert('Error updating item: ' + error.message);
        return;
    }

    item.completed = !item.completed;
    items.sort((a, b) => {
        if (a.completed === b.completed) return 0;
        return a.completed ? 1 : -1;
    });
    renderItems();
}

async function deleteItem(item) {
    const { error } = await supabase
        .from('items')
        .delete()
        .eq('id', item.id);

    if (error) {
        alert('Error deleting item: ' + error.message);
        return;
    }

    items = items.filter(i => i.id !== item.id);
    renderItems();
    updateListItemCount();
}

async function updateListItemCount() {
    if (!currentList) return;

    const count = items.filter(i => !i.completed).length;
    currentList.item_count = count;

    await supabase
        .from('lists')
        .update({ item_count: count })
        .eq('id', currentList.id);

    renderLists();
}

// Initialize the app
init();
