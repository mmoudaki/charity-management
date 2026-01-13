// Reports Module
const Reports = {
    init() {
        console.log('Reports module initialized');
    },
    
    fetchOverview() {
        return fetch('/api/reports/overview')
            .then(response => response.json());
    },
    
    fetchDonorReports() {
        return fetch('/api/reports/donors')
            .then(response => response.json());
    },
    
    fetchPatientReports() {
        return fetch('/api/reports/patients')
            .then(response => response.json());
    },
    
    fetchFinancialReports() {
        return fetch('/api/reports/financial')
            .then(response => response.json());
    }
};
