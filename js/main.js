const STORAGE_KEY = "contacthub_contacts";
const ALLOWED_GROUPS = ["family", "friends", "work", "school", "other"];
const AVATAR_COLORS = [
  "#ef4444",
  "#3b82f6",
  "#6366f1",
  "#10b981",
  "#f97316",
  "#ec4899",
  "#8b5cf6",
  "#0ea5e9"
];

const addContactBtn = document.getElementById("addContactBtn");
const totalContactsEl = document.getElementById("totalContacts");
const favoritesCountEl = document.getElementById("favoritesCount");
const emergencyCountEl = document.getElementById("emergencyCount");
const contactsCountEl = document.getElementById("contactsCount");
const searchInput = document.getElementById("searchInput");
const rowData = document.getElementById("rowData");
const favoritesList = document.getElementById("favoritesList");
const emergencyList = document.getElementById("emergencyList");
const addContactModalEl = document.getElementById("addContactModal");
const addContactModalLabel = document.getElementById("addContactModalLabel");
const contactForm = document.getElementById("contactForm");
const photoPreview = document.querySelector(".contact-photo-preview");
const photoInput = document.getElementById("photoInput");
const fullNameInput = document.getElementById("fullName");
const phoneNumberInput = document.getElementById("phoneNumber");
const emailAddressInput = document.getElementById("emailAddress");
const addressInput = document.getElementById("address");
const groupInput = document.getElementById("group");
const notesInput = document.getElementById("notes");
const isFavoriteInput = document.getElementById("isFavorite");
const isEmergencyInput = document.getElementById("isEmergency");
const saveContactBtn = document.getElementById("saveContactBtn");
const updateContactBtn = document.getElementById("updateContactBtn");

const contactModal = bootstrap.Modal.getOrCreateInstance(addContactModalEl);

let contacts = loadContacts();
let editingId = null;
let currentPhoto = "";

function loadContacts() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveContacts() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(contacts));
    return true;
  } catch (error) {
    Swal.fire({
      icon: "error",
      title: "Storage Full",
      text: "Could not save changes. Try using a smaller photo."
    });
    return false;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function getInitials(name) {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function avatarBg(color) {
  const c = escapeHtml(color);
  return `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 70%, #000))`;
}

function capitalize(value) {
  const text = String(value || "");
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

function normalizePhone(phone) {
  return String(phone || "")
    .replace(/[\s\-()]/g, "")
    .replace(/^(\+2|002)/, "");
}

function isValidImageDataUrl(value) {
  return typeof value === "string" && value.startsWith("data:image/");
}

function renderPhotoPreview(photo) {
  if (isValidImageDataUrl(photo)) {
    photoPreview.innerHTML = `<img src="${escapeHtml(photo)}" alt="Contact Preview" />`;
  } else {
    photoPreview.innerHTML = `<i class="fas fa-user"></i>`;
  }
}

function resetForm() {
  contactForm.reset();
  editingId = null;
  currentPhoto = "";
  photoInput.value = "";
  renderPhotoPreview("");
  addContactModalLabel.textContent = "Add New Contact";
  saveContactBtn.classList.remove("d-none");
  updateContactBtn.classList.add("d-none");
}

function getFormData() {
  const groupValue = groupInput.value.trim().toLowerCase();
  return {
    fullName: fullNameInput.value.trim(),
    phone: phoneNumberInput.value.trim(),
    email: emailAddressInput.value.trim(),
    address: addressInput.value.trim(),
    group: ALLOWED_GROUPS.includes(groupValue) ? groupValue : "",
    notes: notesInput.value.trim(),
    photo: currentPhoto,
    isFavorite: isFavoriteInput.checked,
    isEmergency: isEmergencyInput.checked
  };
}

function validateContact(data, excludeId) {
  if (data.fullName.length < 2 || !/\p{L}/u.test(data.fullName)) {
    Swal.fire({
      icon: "warning",
      title: "Invalid Name",
      text: "Please enter a valid full name (at least 2 characters)."
    });
    fullNameInput.focus();
    return false;
  }

  const normalizedPhone = normalizePhone(data.phone);
  if (!/^01[0125][0-9]{8}$/.test(normalizedPhone)) {
    Swal.fire({
      icon: "warning",
      title: "Invalid Phone Number",
      text: "Please enter a valid Egyptian phone number (e.g., 01012345678)."
    });
    phoneNumberInput.focus();
    return false;
  }

  const duplicate = contacts.find(function (contact) {
    return (
      normalizePhone(contact.phone) === normalizedPhone &&
      contact.id !== excludeId
    );
  });

  if (duplicate) {
    Swal.fire({
      icon: "error",
      title: "Duplicate Phone Number",
      text: `A contact with this phone number already exists: ${duplicate.fullName}`
    });
    phoneNumberInput.focus();
    return false;
  }

  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) {
    Swal.fire({
      icon: "warning",
      title: "Invalid Email",
      text: "Please enter a valid email address."
    });
    emailAddressInput.focus();
    return false;
  }

  return true;
}

function renderAvatarContent(contact) {
  if (isValidImageDataUrl(contact.photo)) {
    return `<img src="${escapeHtml(contact.photo)}" alt="${escapeHtml(contact.fullName)}" />`;
  }
  return escapeHtml(getInitials(contact.fullName));
}

function renderStats() {
  const favoritesCount = contacts.filter(function (contact) {
    return contact.isFavorite;
  }).length;
  const emergencyCount = contacts.filter(function (contact) {
    return contact.isEmergency;
  }).length;

  totalContactsEl.textContent = contacts.length;
  contactsCountEl.textContent = contacts.length;
  favoritesCountEl.textContent = favoritesCount;
  emergencyCountEl.textContent = emergencyCount;
}

function renderContacts() {
  const query = searchInput.value.trim().toLowerCase();
  const normalizedQuery = normalizePhone(query);

  const filteredContacts = contacts.filter(function (contact) {
    if (!query) return true;
    const has = function (value) {
      return String(value || "").toLowerCase().includes(query);
    };
    const matchesText =
      has(contact.fullName) ||
      has(contact.phone) ||
      has(contact.email) ||
      has(contact.address) ||
      has(contact.group) ||
      has(contact.notes);
    const matchesNormalizedPhone =
      normalizedQuery &&
      normalizePhone(contact.phone).includes(normalizedQuery);
    return matchesText || matchesNormalizedPhone;
  });

  if (filteredContacts.length === 0) {
    const emptyText =
      contacts.length === 0
        ? "Click &quot;Add Contact&quot; to get started"
        : "Try a different search term";
    rowData.innerHTML = `
      <div class="col-12">
        <div class="empty-state-box">
          <div class="empty-state-icon">
            <i class="fas fa-address-book"></i>
          </div>
          <p class="empty-state-title">No contacts found</p>
          <p class="empty-state-text">${emptyText}</p>
        </div>
      </div>
    `;
    return;
  }

  rowData.innerHTML = filteredContacts
    .map(function (contact) {
      const avatarClasses = ["contact-avatar"];
      if (contact.isFavorite) avatarClasses.push("favorite");
      if (contact.isEmergency) avatarClasses.push("emergency");
      const color = contact.avatarColor || AVATAR_COLORS[0];

      const emailRow = contact.email
        ? `<div class="contact-detail email">
            <i class="fas fa-envelope"></i>
            <span>${escapeHtml(contact.email)}</span>
          </div>`
        : "";

      const addressRow = contact.address
        ? `<div class="contact-detail address">
            <i class="fas fa-map-marker-alt"></i>
            <span>${escapeHtml(contact.address)}</span>
          </div>`
        : "";

      const notesRow = contact.notes
        ? `<div class="contact-detail notes">
            <i class="fas fa-sticky-note"></i>
            <span>${escapeHtml(contact.notes)}</span>
          </div>`
        : "";

      const safeGroup = ALLOWED_GROUPS.includes(contact.group)
        ? contact.group
        : "";
      const groupTag = safeGroup
        ? `<span class="tag ${escapeHtml(safeGroup)}">${escapeHtml(capitalize(safeGroup))}</span>`
        : "";

      const emergencyTag = contact.isEmergency
        ? `<span class="tag emergency">
            <i class="fas fa-heartbeat"></i> Emergency
          </span>`
        : "";

      const tagsSection =
        groupTag || emergencyTag
          ? `<div class="contact-tags">${groupTag}${emergencyTag}</div>`
          : "";

      const id = escapeHtml(contact.id);
      const extras =
        emailRow || addressRow || notesRow
          ? `<div class="contact-extra">${emailRow}${addressRow}${notesRow}</div>`
          : "";
      const emailBtn = contact.email
        ? `<button type="button" class="contact-action email" title="Email" data-action="email" data-id="${id}"><i class="fas fa-envelope"></i></button>`
        : "";

      return `
        <div class="contact-card">
          <div class="contact-body">
            <div class="contact-header">
              <div class="${avatarClasses.join(" ")}" style="background: ${avatarBg(color)}">
                ${renderAvatarContent(contact)}
              </div>
              <div class="contact-info">
                <h4>${escapeHtml(contact.fullName)}</h4>
                <div class="contact-detail phone">
                  <i class="fas fa-phone"></i>
                  <span>${escapeHtml(contact.phone)}</span>
                </div>
              </div>
            </div>
            ${extras}
            ${tagsSection}
          </div>
          <div class="contact-actions">
            <button type="button" class="contact-action call" title="Call" data-action="call" data-id="${id}"><i class="fas fa-phone"></i></button>
            ${emailBtn}
            <button type="button" class="contact-action favorite${contact.isFavorite ? " active" : ""}" title="Favorite" data-action="favorite" data-id="${id}"><i class="${contact.isFavorite ? "fas" : "far"} fa-star"></i></button>
            <button type="button" class="contact-action emergency${contact.isEmergency ? " active" : ""}" title="Emergency" data-action="emergency" data-id="${id}"><i class="${contact.isEmergency ? "fas" : "far"} fa-heart"></i></button>
            <button type="button" class="contact-action edit" title="Edit" data-action="edit" data-id="${id}"><i class="fas fa-pen"></i></button>
            <button type="button" class="contact-action delete" title="Delete" data-action="delete" data-id="${id}"><i class="fas fa-trash"></i></button>
          </div>
        </div>
      `;
    })
    .join("");
}

function renderSidebarList(container, items, emptyMessage, btnClass) {
  if (items.length === 0) {
    container.innerHTML = `<p class="empty-state">${escapeHtml(emptyMessage)}</p>`;
    return;
  }

  container.innerHTML = items
    .map(function (contact) {
      const color = contact.avatarColor || AVATAR_COLORS[0];
      return `
        <div class="sidebar-contact-card">
          <div class="sidebar-contact-avatar" style="background: ${avatarBg(color)}">
            ${renderAvatarContent(contact)}
          </div>
          <div class="sidebar-contact-info">
            <h5>${escapeHtml(contact.fullName)}</h5>
            <p>${escapeHtml(contact.phone)}</p>
          </div>
          <button
            type="button"
            class="sidebar-call-btn ${escapeHtml(btnClass)}"
            title="Call"
            data-action="call"
            data-id="${escapeHtml(contact.id)}"
          >
            <i class="fas fa-phone"></i>
          </button>
        </div>
      `;
    })
    .join("");
}

function renderAll() {
  renderStats();
  renderContacts();

  const favoriteContacts = contacts.filter(function (contact) {
    return contact.isFavorite;
  });
  const emergencyContacts = contacts.filter(function (contact) {
    return contact.isEmergency;
  });

  renderSidebarList(
    favoritesList,
    favoriteContacts,
    "No favorites yet",
    "favorites-call"
  );
  renderSidebarList(
    emergencyList,
    emergencyContacts,
    "No emergency contacts",
    "emergency-call"
  );
}

function addContact() {
  const data = getFormData();
  if (!validateContact(data, null)) return;

  const newContact = {
    id: generateId(),
    fullName: data.fullName,
    phone: data.phone,
    email: data.email,
    address: data.address,
    group: data.group,
    notes: data.notes,
    photo: data.photo,
    avatarColor: AVATAR_COLORS[contacts.length % AVATAR_COLORS.length],
    isFavorite: data.isFavorite,
    isEmergency: data.isEmergency
  };

  contacts.push(newContact);
  if (!saveContacts()) {
    contacts.pop();
    return;
  }

  searchInput.value = "";
  renderAll();
  contactModal.hide();

  Swal.fire({
    icon: "success",
    title: "Added!",
    text: "Contact has been added successfully.",
    timer: 1500,
    showConfirmButton: false
  });
}

function populateFormForEdit(contact) {
  editingId = contact.id;
  currentPhoto = isValidImageDataUrl(contact.photo) ? contact.photo : "";
  fullNameInput.value = contact.fullName || "";
  phoneNumberInput.value = contact.phone || "";
  emailAddressInput.value = contact.email || "";
  addressInput.value = contact.address || "";
  groupInput.value = contact.group || "";
  notesInput.value = contact.notes || "";
  isFavoriteInput.checked = Boolean(contact.isFavorite);
  isEmergencyInput.checked = Boolean(contact.isEmergency);
  renderPhotoPreview(currentPhoto);
  addContactModalLabel.textContent = "Edit Contact";
  saveContactBtn.classList.add("d-none");
  updateContactBtn.classList.remove("d-none");
  contactModal.show();
}

function updateContact() {
  if (!editingId) return;
  const index = contacts.findIndex(function (contact) {
    return contact.id === editingId;
  });
  if (index === -1) return;

  const data = getFormData();
  if (!validateContact(data, editingId)) return;

  const previous = contacts[index];
  contacts[index] = {
    id: previous.id,
    fullName: data.fullName,
    phone: data.phone,
    email: data.email,
    address: data.address,
    group: data.group,
    notes: data.notes,
    photo: data.photo,
    avatarColor:
      previous.avatarColor || AVATAR_COLORS[index % AVATAR_COLORS.length],
    isFavorite: data.isFavorite,
    isEmergency: data.isEmergency
  };

  if (!saveContacts()) {
    contacts[index] = previous;
    return;
  }

  renderAll();
  contactModal.hide();

  Swal.fire({
    icon: "success",
    title: "Updated!",
    text: "Contact has been updated successfully.",
    timer: 1500,
    showConfirmButton: false
  });
}

function deleteContact(contact) {
  Swal.fire({
    title: "Delete Contact?",
    text: `Are you sure you want to delete ${contact.fullName}? This action cannot be undone.`,
    icon: "warning",
    showCancelButton: true,
    confirmButtonColor: "#dc2626",
    cancelButtonColor: "#6b7280",
    confirmButtonText: "Yes, delete it!"
  }).then(function (result) {
    if (!result.isConfirmed) return;

    const backup = contacts.slice();
    contacts = contacts.filter(function (item) {
      return item.id !== contact.id;
    });

    if (!saveContacts()) {
      contacts = backup;
      return;
    }

    renderAll();

    Swal.fire({
      icon: "success",
      title: "Deleted!",
      text: "Contact has been deleted.",
      timer: 1500,
      showConfirmButton: false
    });
  });
}

function toggleFlag(contact, field) {
  contact[field] = !contact[field];
  if (!saveContacts()) {
    contact[field] = !contact[field];
    return;
  }
  renderAll();
}

function handleCardAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  const id = button.dataset.id;
  const action = button.dataset.action;
  const contact = contacts.find(function (item) {
    return item.id === id;
  });
  if (!contact) return;

  if (action === "call") {
    window.location.href = `tel:${contact.phone}`;
  } else if (action === "email") {
    if (contact.email) {
      window.location.href = `mailto:${contact.email}`;
    } else {
      Swal.fire({
        icon: "info",
        title: "No Email",
        text: "This contact does not have an email address."
      });
    }
  } else if (action === "favorite") {
    toggleFlag(contact, "isFavorite");
  } else if (action === "emergency") {
    toggleFlag(contact, "isEmergency");
  } else if (action === "edit") {
    populateFormForEdit(contact);
  } else if (action === "delete") {
    deleteContact(contact);
  }
}

function handleSidebarAction(event) {
  const button = event.target.closest("[data-action='call']");
  if (!button) return;

  const contact = contacts.find(function (item) {
    return item.id === button.dataset.id;
  });
  if (!contact) return;

  window.location.href = `tel:${contact.phone}`;
}

photoInput.addEventListener("change", function () {
  const file = photoInput.files[0];
  if (!file) return;

  if (!file.type.startsWith("image/")) {
    photoInput.value = "";
    Swal.fire({
      icon: "warning",
      title: "Invalid File",
      text: "Please select a valid image file."
    });
    return;
  }

  if (file.size > 1.5 * 1024 * 1024) {
    photoInput.value = "";
    Swal.fire({
      icon: "warning",
      title: "Image Too Large",
      text: "Please choose an image smaller than 1.5 MB."
    });
    return;
  }

  const reader = new FileReader();
  reader.onload = function (event) {
    currentPhoto = event.target.result;
    renderPhotoPreview(currentPhoto);
  };
  reader.readAsDataURL(file);
});

saveContactBtn.addEventListener("click", addContact);
updateContactBtn.addEventListener("click", updateContact);

contactForm.addEventListener("submit", function (event) {
  event.preventDefault();
  if (editingId) {
    updateContact();
  } else {
    addContact();
  }
});

searchInput.addEventListener("input", renderContacts);
rowData.addEventListener("click", handleCardAction);
favoritesList.addEventListener("click", handleSidebarAction);
emergencyList.addEventListener("click", handleSidebarAction);

addContactModalEl.addEventListener("show.bs.modal", function (event) {
  if (event.relatedTarget === addContactBtn) {
    resetForm();
  }
});

addContactModalEl.addEventListener("hidden.bs.modal", resetForm);

renderAll();