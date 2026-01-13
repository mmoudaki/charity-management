// Donations Module
const Donations = {
    init() {
        console.log('Donations module initialized');
    },
    
    fetchDonations() {
        return fetch('/api/donations')
            .then(response => response.json());
    },
    
    addDonation(data) {
        return fetch('/api/donations', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    updateDonation(id, data) {
        return fetch(`/api/donations/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    deleteDonation(id) {
        return fetch(`/api/donations/${id}`, {
            method: 'DELETE'
        }).then(response => response.json());
    }
};
