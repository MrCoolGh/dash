// add hovered class to selected list item
let list = document.querySelectorAll(".navigation li");

function activeLink() {
  list.forEach((item) => {
    item.classList.remove("hovered");
  });
  this.classList.add("hovered");
}

list.forEach((item) => item.addEventListener("mouseover", activeLink));

// Menu Toggle
let toggle = document.querySelector(".toggle");
let navigation = document.querySelector(".navigation");
let main = document.querySelector(".main");

toggle.onclick = function () {
  navigation.classList.toggle("active");
  main.classList.toggle("active");
};



// Show/hide actions menu for each user row, close on outside click, or on new click
function toggleActionsMenu(e, id) {
  e.stopPropagation();
  // Hide all first
  document.querySelectorAll('.users-action-dropdown-v2').forEach(el => el.style.display = 'none');
  const dropdown = document.getElementById('users-action-dropdown-' + id);
  dropdown.style.display = dropdown.style.display === 'flex' ? 'none' : 'flex';
  dropdown.style.flexDirection = 'column';
}

// Hide menu when clicking outside
document.addEventListener('click', function(e) {
  document.querySelectorAll('.users-action-dropdown-v2').forEach(el => el.style.display = 'none');
});

// --- Actions for menu (stub implementations) ---
function changeUserRole(e, id, role) {
  e.stopPropagation();
  // Change status in the table row
  const statusCell = document.querySelector(`#users-action-dropdown-${id}`).closest('tr').querySelector('.users-status-v2');
  statusCell.textContent = (role === 'Admin') ? 'Admin' : 'User';
  statusCell.className = 'users-status-v2 ' + (role === 'Admin' ? 'users-status-admin-v2' : 'users-status-active-v2');
  // Hide menu
  document.getElementById('users-action-dropdown-' + id).style.display = 'none';
}

function viewDetails(e, id) {
  e.stopPropagation();
  alert('View details for user ' + id);
  document.getElementById('users-action-dropdown-' + id).style.display = 'none';
}

function suspendUser(e, id) {
  e.stopPropagation();
  const statusCell = document.querySelector(`#users-action-dropdown-${id}`).closest('tr').querySelector('.users-status-v2');
  statusCell.textContent = 'Suspended';
  statusCell.className = 'users-status-v2 users-status-suspended-v2';
  document.getElementById('users-action-dropdown-' + id).style.display = 'none';
}

function deleteUser(e, id) {
  e.stopPropagation();
  if (confirm('Delete user ' + id + '?')) {
    document.querySelector(`#users-action-dropdown-${id}`).closest('tr').remove();
  }
}

// Optionally, style admin status
const style = document.createElement('style');
style.textContent = `
.users-status-admin-v2 { background: #e6f1fe; color: #247cff; }
`;
document.head.appendChild(style);