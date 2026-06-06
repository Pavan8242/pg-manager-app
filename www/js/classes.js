/* ============================================================
   classes.js — Class & Section Management
   ============================================================ */

const Classes = (() => {

  function render() {
    const list    = DB.getClasses();
    const el      = document.getElementById('classList');
    if (!list.length) {
      el.innerHTML = `<div class="empty"><svg viewBox="0 0 24 24"><path d="M3 7h18M3 12h18M3 17h18"/></svg><div class="empty-title">No classes yet</div><div class="empty-sub">Tap + Add Class to get started</div></div>`;
      return;
    }
    el.innerHTML = list.map(c => {
      const count = DB.getStudentsByClass(c.id).length;
      return `<div class="list-item fade-in">
        <div class="avatar">${c.name.charAt(0)}</div>
        <div class="item-info">
          <div class="item-name">${c.displayName}</div>
          <div class="item-sub">${count} student${count !== 1 ? 's' : ''}</div>
        </div>
        <div class="item-actions">
          <button class="btn btn-outline btn-xs" onclick="Classes.edit('${c.id}')">Edit</button>
          <button class="btn btn-danger btn-xs" onclick="Classes.remove('${c.id}')">Delete</button>
        </div>
      </div>`;
    }).join('');
  }

  function openAdd() {
    document.getElementById('classEditId').value = '';
    document.getElementById('classNameInput').value = '';
    document.getElementById('classSectionInput').value = '';
    document.getElementById('classSheetTitle').textContent = 'Add Class';
    App.openSheet('classSheet');
  }

  function edit(id) {
    const c = DB.getClassById(id);
    if (!c) return;
    document.getElementById('classEditId').value = id;
    document.getElementById('classNameInput').value = c.name;
    document.getElementById('classSectionInput').value = c.section || '';
    document.getElementById('classSheetTitle').textContent = 'Edit Class';
    App.openSheet('classSheet');
  }

  function save() {
    const name    = document.getElementById('classNameInput').value.trim();
    const section = document.getElementById('classSectionInput').value.trim();
    const editId  = document.getElementById('classEditId').value;

    if (name.length < 2) { App.toast('Enter a valid class name'); return; }
    if (section && !/^[A-Za-z0-9 -]{1,10}$/.test(section)) {
      App.toast('Section should be short and simple');
      return;
    }

    const displayName = section ? `${name} - ${section}` : name;
    const duplicate = DB.getClasses().some(c =>
      c.displayName.toLowerCase() === displayName.toLowerCase() && c.id !== editId
    );
    if (duplicate) { App.toast('This class already exists'); return; }

    if (editId) {
      DB.updateClass(editId, { name, section, displayName });
      App.toast('Class updated ✅');
    } else {
      DB.addClass({ name, section, displayName });
      App.toast('Class added ✅');
    }

    App.closeSheet('classSheet');
    render();
  }

  function remove(id) {
    const c       = DB.getClassById(id);
    const count   = DB.getStudentsByClass(id).length;
    const msg     = count
      ? `Delete "${c.displayName}"? This will also delete ${count} student(s) and their data.`
      : `Delete "${c.displayName}"?`;
    if (!confirm(msg)) return;
    DB.deleteClass(id);
    App.toast('Class deleted');
    render();
  }

  // Used by other modules to populate class dropdowns
  function getOptions(placeholder = '-- Select Class --') {
    const list = DB.getClasses();
    return `<option value="">${placeholder}</option>` +
      list.map(c => `<option value="${c.id}">${c.displayName}</option>`).join('');
  }

  return { render, openAdd, edit, save, remove, getOptions };

})();
