// Patients Module
const Patients = {
    init() {
        console.log('Patients module initialized');
    },
    
    fetchPatients() {
        return fetch('/api/patients')
            .then(response => response.json());
    },
    
    addPatient(data) {
        return fetch('/api/patients', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    updatePatient(id, data) {
        return fetch(`/api/patients/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        }).then(response => response.json());
    },
    
    deletePatient(id) {
        return fetch(`/api/patients/${id}`, {
            method: 'DELETE'
        }).then(response => response.json());
    }
};
