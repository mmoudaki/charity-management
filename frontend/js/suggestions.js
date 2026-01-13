// Suggestions Module
const Suggestions = {
    init() {
        console.log('Suggestions module initialized');
    },
    
    fetchSuggestions() {
        return fetch('/api/patient-suggestions')
            .then(response => response.json());
    },
    
    addSuggestion(data) {
        return fetch('/api/patient-suggestions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    approveSuggestion(id) {
        return fetch(`/api/patient-suggestions/${id}/approve`, {
            method: 'PUT'
        }).then(response => response.json());
    },
    
    rejectSuggestion(id) {
        return fetch(`/api/patient-suggestions/${id}/reject`, {
            method: 'PUT'
        }).then(response => response.json());
    }
};
