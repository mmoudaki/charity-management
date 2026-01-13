// Donors Module
const Donors = {
    init() {
        console.log('Donors module initialized');
    },
    
    fetchDonors() {
        return fetch('/api/donors')
            .then(response => response.json());
    },
    
    addDonor(data) {
        return fetch('/api/donors', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    updateDonor(id, data) {
        return fetch(`/api/donors/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    deleteDonor(id) {
        return fetch(`/api/donors/${id}`, {
            method: 'DELETE'
        }).then(response => response.json());
    }
};
