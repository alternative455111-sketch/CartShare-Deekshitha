const STORAGE_PREFIX = 'cartshare:room:';
const USER_KEY = 'cartshare:displayName';
const ACTIVE_ROOM_KEY = 'cartshare:activeRoom';
const DELIVERY_GOAL = 75;
const ITEM_EMOJIS = ['🥑', '🍞', '🥛', '🍓', '🥕', '🧀', '🍋', '☕', '🥬', '🍪'];

const welcomeView = document.querySelector('#welcome-view');
const roomView = document.querySelector('#room-view');
const entryForm = document.querySelector('#entry-form');
const nameInput = document.querySelector('#display-name');
const roomCodeInput = document.querySelector('#room-code');
const entryMessage = document.querySelector('#entry-message');
const itemForm = document.querySelector('#item-form');
const cartItems = document.querySelector('#cart-items');
const toast = document.querySelector('#toast');

let currentRoom = null;
let currentUser = '';
let toastTimer;

function roomStorageKey(code) {
  return `${STORAGE_PREFIX}${code}`;
}

function readRoom(code) {
  try {
    const stored = localStorage.getItem(roomStorageKey(code));
    if (!stored) return null;
    const room = JSON.parse(stored);
    if (!room || room.code !== code || !Array.isArray(room.items) || !Array.isArray(room.activity)) return null;
    return room;
  } catch {
    return null;
  }
}

function saveRoom(room) {
  try {
    localStorage.setItem(roomStorageKey(room.code), JSON.stringify(room));
    return true;
  } catch {
    showToast('Could not save this room. Check your browser storage settings.');
    return false;
  }
}

function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function makeRoomCode() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code;
  do {
    code = Array.from({ length: 6 }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('');
  } while (readRoom(code));
  return code;
}

function cleanName(value) {
  return value.trim().replace(/\s+/g, ' ').slice(0, 24);
}

function enterRoom(room) {
  currentRoom = room;
  currentUser = cleanName(nameInput.value || sessionStorage.getItem(USER_KEY) || 'Shopper');
  sessionStorage.setItem(USER_KEY, currentUser);
  sessionStorage.setItem(ACTIVE_ROOM_KEY, room.code);
  nameInput.value = currentUser;
  welcomeView.hidden = true;
  roomView.hidden = false;
  document.querySelector('#topbar-name').textContent = currentUser;
  document.querySelector('#room-title').textContent = 'Weekend groceries';
  document.querySelector('#room-code-display').textContent = room.code;
  renderRoom();
}

function createRoom() {
  const name = cleanName(nameInput.value);
  if (!name) {
    entryMessage.textContent = 'Add your name first so your crew knows who’s here.';
    nameInput.focus();
    return;
  }
  entryMessage.textContent = '';
  const code = makeRoomCode();
  const room = { code, createdAt: new Date().toISOString(), items: [], activity: [] };
  appendActivity(room, 'created', { user: name });
  if (saveRoom(room)) enterRoom(room);
}

function joinRoom(event) {
  event.preventDefault();
  const name = cleanName(nameInput.value);
  const code = roomCodeInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!name) {
    entryMessage.textContent = 'Add your name before joining a room.';
    nameInput.focus();
    return;
  }
  if (!code) {
    entryMessage.textContent = 'Enter a room code to join your crew.';
    roomCodeInput.focus();
    return;
  }
  const room = readRoom(code);
  if (!room) {
    entryMessage.textContent = 'We couldn’t find that room on this device. Check the code or create a new room.';
    roomCodeInput.focus();
    return;
  }
  entryMessage.textContent = '';
  appendActivity(room, 'joined', { user: name });
  if (saveRoom(room)) enterRoom(room);
}

function appendActivity(room, action, details) {
  room.activity.unshift({ id: createId(), action, ...details, at: new Date().toISOString() });
  room.activity = room.activity.slice(0, 60);
}

function handleAddItem(event) {
  event.preventDefault();
  if (!currentRoom) return;
  const name = document.querySelector('#item-name').value.trim();
  const quantity = Number(document.querySelector('#item-quantity').value);
  const price = Number(document.querySelector('#item-price').value);
  if (!name || !Number.isInteger(quantity) || quantity < 1 || quantity > 99 || !Number.isFinite(price) || price <= 0) {
    showToast('Add an item, quantity, and valid price to continue.');
    return;
  }
  const item = {
    id: createId(),
    name: name.slice(0, 60),
    quantity,
    price: Math.round(price * 100) / 100,
    addedBy: currentUser,
    emoji: ITEM_EMOJIS[Math.floor(Math.random() * ITEM_EMOJIS.length)],
    addedAt: new Date().toISOString(),
  };
  currentRoom.items.push(item);
  appendActivity(currentRoom, 'added', { user: currentUser, itemName: item.name, quantity });
  if (saveRoom(currentRoom)) {
    renderRoom();
    itemForm.reset();
    document.querySelector('#item-quantity').value = '1';
    document.querySelector('#item-name').focus();
    showToast(`${item.name} added to the group cart.`);
  }
}

function removeItem(itemId) {
  const index = currentRoom?.items.findIndex((item) => item.id === itemId) ?? -1;
  if (index < 0) return;
  const [item] = currentRoom.items.splice(index, 1);
  appendActivity(currentRoom, 'removed', { user: currentUser, itemName: item.name });
  if (saveRoom(currentRoom)) {
    renderRoom();
    showToast(`${item.name} removed from the cart.`);
  }
}

function formatMoney(value) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(value);
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || '?';
}

function formatRelativeTime(value) {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return 'just now';
  const seconds = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (seconds < 45) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' }).format(time);
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderItems() {
  cartItems.replaceChildren();
  document.querySelector('#empty-cart').hidden = currentRoom.items.length > 0;
  for (const item of currentRoom.items) {
    const row = element('li', 'cart-item');
    const primary = element('div', 'item-primary');
    primary.append(element('span', 'item-emoji', item.emoji || '🛍️'));
    const description = element('div');
    description.append(element('div', 'item-name', item.name));
    description.append(element('div', 'item-meta', `${item.quantity} × ${formatMoney(item.price)} · added by ${item.addedBy}`));
    primary.append(description);
    row.append(primary);
    row.append(element('span', 'item-price', formatMoney(item.quantity * item.price)));
    const remove = element('button', 'remove-item', '×');
    remove.type = 'button';
    remove.setAttribute('aria-label', `Remove ${item.name}`);
    remove.title = 'Remove item';
    remove.addEventListener('click', () => removeItem(item.id));
    row.append(remove);
    cartItems.append(row);
  }
}

function renderActivity() {
  const list = document.querySelector('#activity-list');
  const empty = document.querySelector('#empty-activity');
  list.replaceChildren();
  empty.hidden = currentRoom.activity.length > 0;
  for (const activity of currentRoom.activity.slice(0, 7)) {
    const row = element('li', 'activity-row');
    row.append(element('span', 'activity-avatar', initials(activity.user || 'Shopper')));
    const detail = element('div', 'activity-text');
    const message = element('span');
    const actor = element('strong', '', activity.user || 'Someone');
    message.append(actor);
    if (activity.action === 'created') message.append(document.createTextNode(' started this room'));
    if (activity.action === 'joined') message.append(document.createTextNode(' joined the room'));
    if (activity.action === 'added') {
      message.append(document.createTextNode(' added '));
      message.append(element('strong', '', activity.itemName || 'an item'));
      message.append(document.createTextNode(` · qty ${activity.quantity || 1}`));
    }
    if (activity.action === 'removed') {
      message.append(document.createTextNode(' removed '));
      message.append(element('strong', '', activity.itemName || 'an item'));
    }
    detail.append(message, element('time', 'activity-time', formatRelativeTime(activity.at)));
    row.append(detail);
    list.append(row);
  }
}

function renderPeople() {
  const users = [currentUser];
  for (const event of currentRoom.activity) {
    if (event.user && !users.some((name) => name.toLowerCase() === event.user.toLowerCase())) users.push(event.user);
  }
  const list = document.querySelector('#people-list');
  list.replaceChildren();
  for (const name of users.slice(0, 6)) {
    const row = element('div', 'person-row');
    const avatar = element('span', `avatar${name === currentUser ? ' avatar-you' : ''}`, initials(name));
    avatar.setAttribute('aria-hidden', 'true');
    const info = element('div');
    info.append(element('span', 'person-name', name));
    info.append(element('span', 'person-label', name === currentUser ? 'Shopping in this room' : 'Room shopper'));
    row.append(avatar, info);
    if (name === currentUser) row.append(element('span', 'you-tag', 'YOU'));
    list.append(row);
  }
  if (users.length > 6) list.append(element('div', 'person-label', `and ${users.length - 6} more shoppers`));
  document.querySelector('#people-count').textContent = String(users.length);
  document.querySelector('#cart-members').textContent = `${users.length} ${users.length === 1 ? 'shopper' : 'shoppers'}`;
}

function renderTotals() {
  const subtotal = currentRoom.items.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const safeSubtotal = Math.round(subtotal * 100) / 100;
  const remaining = Math.max(0, DELIVERY_GOAL - safeSubtotal);
  document.querySelector('#item-count').textContent = String(currentRoom.items.length);
  document.querySelector('#cart-total').textContent = formatMoney(safeSubtotal);
  document.querySelector('#threshold-remaining').textContent = remaining > 0 ? `Add ${formatMoney(remaining)} to unlock` : 'Free delivery unlocked!';
  document.querySelector('#threshold-caption').textContent = remaining > 0 ? 'Every little bit gets the group closer.' : 'Nice work, your group hit the delivery goal.';
  const progress = document.querySelector('.progress-track');
  const percent = Math.min(100, (safeSubtotal / DELIVERY_GOAL) * 100);
  document.querySelector('#progress-fill').style.width = `${percent}%`;
  progress.setAttribute('aria-valuenow', String(Math.min(DELIVERY_GOAL, safeSubtotal).toFixed(2)));
}

function renderRoom() {
  if (!currentRoom) return;
  document.querySelector('#room-code-display').textContent = currentRoom.code;
  document.querySelector('#print-room-code').textContent = currentRoom.code;
  document.querySelector('#print-date').textContent = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date());
  renderItems();
  renderTotals();
  renderActivity();
  renderPeople();
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
}

async function copyRoomCode() {
  if (!currentRoom) return;
  try {
    await navigator.clipboard.writeText(currentRoom.code);
    showToast(`Room code ${currentRoom.code} copied.`);
  } catch {
    const temporary = document.createElement('textarea');
    temporary.value = currentRoom.code;
    temporary.style.position = 'fixed';
    temporary.style.opacity = '0';
    document.body.append(temporary);
    temporary.select();
    document.execCommand('copy');
    temporary.remove();
    showToast(`Room code ${currentRoom.code} copied.`);
  }
}

function leaveRoom() {
  currentRoom = null;
  sessionStorage.removeItem(ACTIVE_ROOM_KEY);
  roomView.hidden = true;
  welcomeView.hidden = false;
  entryMessage.textContent = '';
  roomCodeInput.value = '';
  nameInput.value = currentUser;
  document.querySelector('#topbar-name').textContent = currentUser || 'Your space';
}

entryForm.addEventListener('submit', joinRoom);
document.querySelector('#create-room').addEventListener('click', createRoom);
itemForm.addEventListener('submit', handleAddItem);
document.querySelector('#print-receipt').addEventListener('click', () => window.print());
document.querySelector('#copy-code').addEventListener('click', copyRoomCode);
document.querySelector('#back-to-welcome').addEventListener('click', leaveRoom);
roomCodeInput.addEventListener('input', () => {
  roomCodeInput.value = roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
});
nameInput.addEventListener('input', () => {
  entryMessage.textContent = '';
});
window.addEventListener('storage', (event) => {
  if (!currentRoom || event.key !== roomStorageKey(currentRoom.code)) return;
  if (!event.newValue) {
    showToast('This room was removed from browser storage.');
    leaveRoom();
    return;
  }
  try {
    const updated = JSON.parse(event.newValue);
    if (updated?.code === currentRoom.code && Array.isArray(updated.items) && Array.isArray(updated.activity)) {
      currentRoom = updated;
      renderRoom();
    }
  } catch {
    showToast('A room update could not be read.');
  }
});

nameInput.value = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY) || '';
const savedRoomCode = sessionStorage.getItem(ACTIVE_ROOM_KEY);
if (savedRoomCode) {
  const savedRoom = readRoom(savedRoomCode);
  if (savedRoom) enterRoom(savedRoom);
  else sessionStorage.removeItem(ACTIVE_ROOM_KEY);
}
