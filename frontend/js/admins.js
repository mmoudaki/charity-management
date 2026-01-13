// Admins Module
const Admins = {
    init() {
        console.log('Admins module initialized');
    },
    
    fetchAdmins() {
        return fetch('/api/admins')
            .then(response => response.json());
    },
    
    addAdmin(data) {
        return fetch('/api/admins', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    updateAdmin(id, data) {
        return fetch(`/api/admins/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    deleteAdmin(id) {
        return fetch(`/api/admins/${id}`, {
            method: 'DELETE'
        }).then(response => response.json());
    }
};
