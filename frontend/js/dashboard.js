// ===== إدارة المتبرعين =====
let currentPage = 1;
let totalPages = 1;
let donorsData = [];

async function loadDonors() {
    try {
        app.showLoader('جاري تحميل بيانات المتبرعين...');
        
        const search = document.getElementById('search-donor')?.value || '';
        const city = document.getElementById('filter-city')?.value || '';
        const status = document.getElementById('filter-status')?.value || '';
        const donationStatus = document.getElementById('filter-donation-status')?.value || '';
        
        const queryParams = new URLSearchParams({
            page: currentPage,
            limit: 10,
            search: search,
            city: city,
            status: status,
            donation_status: donationStatus,
            sort_by: 'created_at',
            sort_order: 'DESC'
        }).toString();
        
        const data = await app.fetchData(`/donors?${queryParams}`);
        donorsData = data.data;
        totalPages = data.pagination?.totalPages || 1;
        
        updateDonorsTable();
        updatePagination();
        
    } catch (error) {
        console.error('Error loading donors:', error);
        app.showToast('فشل تحميل بيانات المتبرعين', 'error');
    } finally {
        app.hideLoader();
    }
}

function updateDonorsTable() {
    const tbody = document.getElementById('donors-table-body');
    
    if (!donorsData || donorsData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center py-4">
                    <div class="text-muted">
                        <i class="fas fa-users fa-2x mb-3"></i>
                        <p>لا توجد بيانات للمتبرعين</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    donorsData.forEach((donor, index) => {
        const rowNumber = (currentPage - 1) * 10 + index + 1;
        
        html += `
            <tr>
                <td>${rowNumber}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="avatar-sm bg-primary rounded-circle d-flex align-items-center justify-content-center me-2">
                            <i class="fas fa-user text-white"></i>
                        </div>
                        <div>
                            <h6 class="mb-0">${donor.full_name}</h6>
                            <small class="text-muted">${donor.donor_type_text || ''}</small>
                        </div>
                    </div>
                </td>
                <td>${donor.email || '-'}</td>
                <td>${donor.phone || '-'}</td>
                <td>${donor.city || '-'}</td>
                <td>${formatCurrency(donor.monthly_donation || 0)}</td>
                <td>${formatCurrency(donor.total_donations || 0)}</td>
                <td>
                    <span class="badge ${getStatusBadgeClass(donor.status)}">
                        ${donor.status_text || donor.status}
                    </span>
                    ${donor.donation_status === 'paused' ? 
                        `<span class="badge bg-warning ms-1">متوقف</span>` : ''}
                    ${donor.is_overdue ? 
                        `<span class="badge bg-danger ms-1">متأخر</span>` : ''}
                </td>
                <td>
                    <div class="table-actions">
                        <button class="action-btn view" title="عرض التفاصيل" onclick="viewDonorDetails(${donor.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" title="تعديل" onclick="editDonor(${donor.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" title="حذف" onclick="deleteDonor(${donor.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

function updatePagination() {
    const pagination = document.getElementById('donors-pagination');
    
    if (totalPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let html = '';
    
    // زر السابق
    html += `
        <li class="page-item ${currentPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage - 1})">
                <i class="fas fa-chevron-right"></i>
            </a>
        </li>
    `;
    
    // أرقام الصفحات
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        html += `
            <li class="page-item ${i === currentPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changePage(${i})">${i}</a>
            </li>
        `;
    }
    
    // زر التالي
    html += `
        <li class="page-item ${currentPage === totalPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePage(${currentPage + 1})">
                <i class="fas fa-chevron-left"></i>
            </a>
        </li>
    `;
    
    pagination.innerHTML = html;
}

function changePage(page) {
    if (page < 1 || page > totalPages || page === currentPage) return;
    
    currentPage = page;
    loadDonors();
}

function getStatusBadgeClass(status) {
    switch (status) {
        case 'active': return 'bg-success';
        case 'inactive': return 'bg-secondary';
        case 'paused': return 'bg-warning';
        default: return 'bg-secondary';
    }
}

async function viewDonorDetails(donorId) {
    try {
        app.showLoader('جاري تحميل بيانات المتبرع...');
        
        const data = await app.fetchData(`/donors/${donorId}`);
        showDonorModal(data.data, 'view');
        
    } catch (error) {
        console.error('Error viewing donor:', error);
        app.showToast('فشل تحميل بيانات المتبرع', 'error');
    } finally {
        app.hideLoader();
    }
}

async function editDonor(donorId) {
    try {
        app.showLoader('جاري تحميل بيانات المتبرع...');
        
        const data = await app.fetchData(`/donors/${donorId}`);
        showDonorModal(data.data, 'edit');
        
    } catch (error) {
        console.error('Error editing donor:', error);
        app.showToast('فشل تحميل بيانات المتبرع', 'error');
    } finally {
        app.hideLoader();
    }
}

async function deleteDonor(donorId) {
    if (!confirm('هل أنت متأكد من حذف هذا المتبرع؟ سيتم تعطيل حسابه فقط.')) {
        return;
    }
    
    try {
        app.showLoader('جاري حذف المتبرع...');
        
        await app.deleteData(`/donors/${donorId}`);
        
        app.showToast('تم حذف المتبرع بنجاح', 'success');
        loadDonors(); // إعادة تحميل القائمة
        
    } catch (error) {
        console.error('Error deleting donor:', error);
        app.showToast(error.message || 'فشل حذف المتبرع', 'error');
    } finally {
        app.hideLoader();
    }
}

function showDonorModal(donorData, mode = 'view') {
    const modalTitle = mode === 'view' ? 'عرض بيانات المتبرع' : 
                      mode === 'edit' ? 'تعديل بيانات المتبرع' : 'إضافة متبرع جديد';
    
    const isViewMode = mode === 'view';
    const donor = donorData || {};
    
    const modalContent = `
        <div class="modal-header">
            <h3>${modalTitle}</h3>
            <button class="modal-close" onclick="closeModal()">&times;</button>
        </div>
        <div class="modal-body">
            <form id="donor-form" onsubmit="handleDonorSubmit(event, ${mode === 'edit' ? donor.id : 'null'})">
                <div class="form-row">
                    <div class="form-group">
                        <label for="full_name">اسم المتبرع *</label>
                        <input type="text" id="full_name" class="form-control" 
                               value="${donor.full_name || ''}" 
                               ${isViewMode ? 'readonly' : 'required'}>
                    </div>
                    <div class="form-group">
                        <label for="email">البريد الإلكتروني *</label>
                        <input type="email" id="email" class="form-control" 
                               value="${donor.email || ''}" 
                               ${isViewMode ? 'readonly' : 'required'}>
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="phone">رقم الهاتف *</label>
                        <input type="tel" id="phone" class="form-control" 
                               value="${donor.phone || ''}" 
                               ${isViewMode ? 'readonly' : 'required'}>
                    </div>
                    <div class="form-group">
                        <label for="city">المدينة *</label>
                        <select id="city" class="form-control" ${isViewMode ? 'disabled' : 'required'}>
                            <option value="">اختر المدينة</option>
                            <option value="الدار البيضاء" ${donor.city === 'الدار البيضاء' ? 'selected' : ''}>الدار البيضاء</option>
                            <option value="الرباط" ${donor.city === 'الرباط' ? 'selected' : ''}>الرباط</option>
                            <option value="فاس" ${donor.city === 'فاس' ? 'selected' : ''}>فاس</option>
                            <option value="مراكش" ${donor.city === 'مراكش' ? 'selected' : ''}>مراكش</option>
                            <option value="طنجة" ${donor.city === 'طنجة' ? 'selected' : ''}>طنجة</option>
                            <option value="أخرى" ${donor.city && !['الدار البيضاء', 'الرباط', 'فاس', 'مراكش', 'طنجة'].includes(donor.city) ? 'selected' : ''}>أخرى</option>
                        </select>
                        ${donor.city && !['الدار البيضاء', 'الرباط', 'فاس', 'مراكش', 'طنجة', 'أخرى'].includes(donor.city) ? 
                            `<input type="text" id="other_city" class="form-control mt-2" value="${donor.city}" ${isViewMode ? 'readonly' : ''} placeholder="اسم المدينة">` : ''}
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="donor_type">نوع المتبرع</label>
                        <select id="donor_type" class="form-control" ${isViewMode ? 'disabled' : ''}>
                            <option value="individual" ${donor.donor_type === 'individual' ? 'selected' : ''}>فرد</option>
                            <option value="company" ${donor.donor_type === 'company' ? 'selected' : ''}>شركة</option>
                            <option value="organization" ${donor.donor_type === 'organization' ? 'selected' : ''}>مؤسسة</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="monthly_donation">التبرع الشهري (درهم)</label>
                        <input type="number" id="monthly_donation" class="form-control" 
                               value="${donor.monthly_donation || 0}" 
                               ${isViewMode ? 'readonly' : ''} min="0" step="100">
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="address">العنوان</label>
                    <textarea id="address" class="form-control" rows="2" 
                              ${isViewMode ? 'readonly' : ''}>${donor.address || ''}</textarea>
                </div>
                
                ${!isViewMode ? `
                    <div class="form-row">
                        <div class="form-group">
                            <label for="donation_status">حالة التبرع</label>
                            <select id="donation_status" class="form-control">
                                <option value="active" ${donor.donation_status === 'active' ? 'selected' : ''}>نشط</option>
                                <option value="paused" ${donor.donation_status === 'paused' ? 'selected' : ''}>متوقف</option>
                                <option value="cancelled" ${donor.donation_status === 'cancelled' ? 'selected' : ''}>ملغى</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="status">حالة الحساب</label>
                            <select id="status" class="form-control">
                                <option value="active" ${donor.status === 'active' ? 'selected' : ''}>نشط</option>
                                <option value="inactive" ${donor.status === 'inactive' ? 'selected' : ''}>غير نشط</option>
                            </select>
                        </div>
                    </div>
                ` : ''}
                
                <div class="form-group">
                    <label for="notes">ملاحظات</label>
                    <textarea id="notes" class="form-control" rows="3" 
                              ${isViewMode ? 'readonly' : ''}>${donor.notes || ''}</textarea>
                </div>
                
                ${!isViewMode ? `
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal()">إلغاء</button>
                        <button type="submit" class="btn btn-primary">
                            ${mode === 'edit' ? 'حفظ التغييرات' : 'إضافة متبرع'}
                        </button>
                    </div>
                ` : ''}
            </form>
            
            ${isViewMode && donor.donations ? `
                <div class="mt-4">
                    <h4>آخر التبرعات</h4>
                    <div class="table-responsive">
                        <table class="table table-sm">
                            <thead>
                                <tr>
                                    <th>المبلغ</th>
                                    <th>التاريخ</th>
                                    <th>المستفيد</th>
                                    <th>الحالة</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${donor.donations.map(donation => `
                                    <tr>
                                        <td>${formatCurrency(donation.amount)}</td>
                                        <td>${formatDate(donation.donation_date)}</td>
                                        <td>${donation.patient_name || '-'}</td>
                                        <td><span class="badge ${getPaymentStatusBadgeClass(donation.payment_status)}">
                                            ${getPaymentStatusText(donation.payment_status)}
                                        </span></td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
    
    showModal(modalContent);
}

async function handleDonorSubmit(event, donorId = null) {
    event.preventDefault();
    
    const formData = {
        full_name: document.getElementById('full_name').value,
        email: document.getElementById('email').value,
        phone: document.getElementById('phone').value,
        city: document.getElementById('city').value === 'أخرى' ? 
              document.getElementById('other_city')?.value || '' : 
              document.getElementById('city').value,
        donor_type: document.getElementById('donor_type').value,
        monthly_donation: parseFloat(document.getElementById('monthly_donation').value) || 0,
        address: document.getElementById('address').value,
        donation_status: document.getElementById('donation_status')?.value || 'active',
        status: document.getElementById('status')?.value || 'active',
        notes: document.getElementById('notes').value
    };
    
    try {
        app.showLoader(donorId ? 'جاري تحديث بيانات المتبرع...' : 'جاري إضافة المتبرع...');
        
        let result;
        if (donorId) {
            result = await app.putData(`/donors/${donorId}`, formData);
        } else {
            result = await app.postData('/donors', formData);
        }
        
        app.showToast(result.message || 'تم الحفظ بنجاح', 'success');
        closeModal();
        loadDonors(); // إعادة تحميل القائمة
        
    } catch (error) {
        console.error('Error saving donor:', error);
        app.showToast(error.message || 'فشل حفظ البيانات', 'error');
    } finally {
        app.hideLoader();
    }
}

function showAddDonorModal() {
    showDonorModal(null, 'add');
}

function showModal(content) {
    const modal = document.getElementById('add-donation-modal') || createModal();
    modal.innerHTML = content;
    modal.classList.add('show');
}

function closeModal() {
    const modal = document.getElementById('add-donation-modal');
    modal.classList.remove('show');
}

function createModal() {
    const modal = document.createElement('div');
    modal.id = 'add-donation-modal';
    modal.className = 'modal';
    document.body.appendChild(modal);
    return modal;
}

// ===== إدارة المرضى =====
let currentPatientPage = 1;
let totalPatientPages = 1;
let patientsData = [];

async function loadPatients() {
    try {
        app.showLoader('جاري تحميل بيانات المرضى...');
        
        const search = document.getElementById('search-patient')?.value || '';
        const city = document.getElementById('filter-city')?.value || '';
        const status = document.getElementById('filter-status')?.value || '';
        const priority = document.getElementById('filter-priority')?.value || '';
        
        const queryParams = new URLSearchParams({
            page: currentPatientPage,
            limit: 10,
            search: search,
            city: city,
            status: status,
            priority: priority,
            sort_by: 'created_at',
            sort_order: 'DESC'
        }).toString();
        
        const data = await app.fetchData(`/patients?${queryParams}`);
        patientsData = data.data;
        totalPatientPages = data.pagination?.totalPages || 1;
        
        updatePatientsTable();
        updatePatientPagination();
        
    } catch (error) {
        console.error('Error loading patients:', error);
        app.showToast('فشل تحميل بيانات المرضى', 'error');
    } finally {
        app.hideLoader();
    }
}

function updatePatientsTable() {
    const tbody = document.getElementById('patients-table-body');
    
    if (!patientsData || patientsData.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center py-4">
                    <div class="text-muted">
                        <i class="fas fa-procedures fa-2x mb-3"></i>
                        <p>لا توجد بيانات للمرضى</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    patientsData.forEach((patient, index) => {
        const rowNumber = (currentPatientPage - 1) * 10 + index + 1;
        
        html += `
            <tr>
                <td>${rowNumber}</td>
                <td>
                    <div class="d-flex align-items-center">
                        <div class="avatar-sm bg-success rounded-circle d-flex align-items-center justify-content-center me-2">
                            <i class="fas fa-procedures text-white"></i>
                        </div>
                        <div>
                            <h6 class="mb-0">${patient.full_name}</h6>
                            <small class="text-muted">${patient.gender || ''} - ${patient.age || ''} سنة</small>
                        </div>
                    </div>
                </td>
                <td>${patient.phone || '-'}</td>
                <td>${patient.city || '-'}</td>
                <td>${patient.disease || '-'}</td>
                <td>${patient.priority_level || '-'}</td>
                <td>
                    <span class="badge ${getPatientStatusBadgeClass(patient.status)}">
                        ${patient.status_text || patient.status}
                    </span>
                </td>
                <td>
                    <div class="table-actions">
                        <button class="action-btn view" title="عرض التفاصيل" onclick="viewPatientDetails(${patient.id})">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="action-btn edit" title="تعديل" onclick="editPatient(${patient.id})">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="action-btn delete" title="حذف" onclick="deletePatient(${patient.id})">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

function updatePatientPagination() {
    const pagination = document.getElementById('patients-pagination');
    
    if (totalPatientPages <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let html = '';
    
    // زر السابق
    html += `
        <li class="page-item ${currentPatientPage === 1 ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePatientPage(${currentPatientPage - 1})">
                <i class="fas fa-chevron-right"></i>
            </a>
        </li>
    `;
    
    // أرقام الصفحات
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPatientPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPatientPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    for (let i = startPage; i <= endPage; i++) {
        html += `
            <li class="page-item ${i === currentPatientPage ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changePatientPage(${i})">${i}</a>
            </li>
        `;
    }
    
    // زر التالي
    html += `
        <li class="page-item ${currentPatientPage === totalPatientPages ? 'disabled' : ''}">
            <a class="page-link" href="#" onclick="changePatientPage(${currentPatientPage + 1})">
                <i class="fas fa-chevron-left"></i>
            </a>
        </li>
    `;
    
    pagination.innerHTML = html;
}

function changePatientPage(page) {
    if (page < 1 || page > totalPatientPages || page === currentPatientPage) return;
    
    currentPatientPage = page;
    loadPatients();
}

function getPatientStatusBadgeClass(status) {
    switch (status) {
        case 'active': return 'bg-success';
        case 'inactive': return 'bg-secondary';
        case 'pending': return 'bg-warning';
        case 'helped': return 'bg-info';
        case 'rejected': return 'bg-danger';
        default: return 'bg-secondary';
    }
}

async function viewPatientDetails(patientId) {
    try {
        app.showLoader('جاري تحميل بيانات المريض...');
        
        const data = await app.fetchData(`/patients/${patientId}`);
        showPatientModal(data.data, 'view');
        
    } catch (error) {
        console.error('Error viewing patient:', error);
        app.showToast('فشل تحميل بيانات المريض', 'error');
    } finally {
        app.hideLoader();
    }
}

async function editPatient(patientId) {
    try {
        app.showLoader('جاري تحميل بيانات المريض...');
        
        const data = await app.fetchData(`/patients/${patientId}`);
        showPatientModal(data.data, 'edit');
        
    } catch (error) {
        console.error('Error editing patient:', error);
        app.showToast('فشل تحميل بيانات المريض', 'error');
    } finally {
        app.hideLoader();
    }
}

async function deletePatient(patientId) {
    if (!confirm('هل أنت متأكد من حذف هذا المريض؟')) {
        return;
    }
    
    try {
        app.showLoader('جاري حذف المريض...');
        
        await app.deleteData(`/patients/${patientId}`);
        
        app.showToast('تم حذف المريض بنجاح', 'success');
        loadPatients(); // إعادة تحميل القائمة
        
    } catch (error) {
        console.error('Error deleting patient:', error);
        app.showToast(error.message || 'فشل حذف المريض', 'error');
    } finally {
        app.hideLoader();
    }
}

function showPatientModal(patientData, mode = 'view') {
    const modalTitle = mode === 'view' ? 'عرض بيانات المريض' : 
                      mode === 'edit' ? 'تعديل بيانات المريض' : 'إضافة مريض جديد';
    
    const isViewMode = mode === 'view';
    const patient = patientData || {};
    
    const modalContent = `
        <div class="modal-header">
            <h3>${modalTitle}</h3>
            <button class="modal-close" onclick="closeModal()">&times;</button>
        </div>
        <div class="modal-body">
            <form id="patient-form" onsubmit="handlePatientSubmit(event, ${mode === 'edit' ? patient.id : 'null'})">
                <div class="form-row">
                    <div class="form-group">
                        <label for="full_name">اسم المريض *</label>
                        <input type="text" id="full_name" class="form-control" 
                               value="${patient.full_name || ''}" 
                               ${isViewMode ? 'readonly' : 'required'}>
                    </div>
                    <div class="form-group">
                        <label for="age">العمر *</label>
                        <input type="number" id="age" class="form-control" 
                               value="${patient.age || ''}" 
                               ${isViewMode ? 'readonly' : 'required'} min="1">
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="gender">الجنس *</label>
                        <select id="gender" class="form-control" ${isViewMode ? 'disabled' : 'required'}>
                            <option value="">اختر الجنس</option>
                            <option value="male" ${patient.gender === 'male' ? 'selected' : ''}>ذكر</option>
                            <option value="female" ${patient.gender === 'female' ? 'selected' : ''}>أنثى</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="phone">رقم الهاتف *</label>
                        <input type="tel" id="phone" class="form-control" 
                               value="${patient.phone || ''}" 
                               ${isViewMode ? 'readonly' : 'required'}>
                    </div>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="city">المدينة *</label>
                        <select id="city" class="form-control" ${isViewMode ? 'disabled' : 'required'}>
                            <option value="">اختر المدينة</option>
                            <option value="الدار البيضاء" ${patient.city === 'الدار البيضاء' ? 'selected' : ''}>الدار البيضاء</option>
                            <option value="الرباط" ${patient.city === 'الرباط' ? 'selected' : ''}>الرباط</option>
                            <option value="فاس" ${patient.city === 'فاس' ? 'selected' : ''}>فاس</option>
                            <option value="مراكش" ${patient.city === 'مراكش' ? 'selected' : ''}>مراكش</option>
                            <option value="طنجة" ${patient.city === 'طنجة' ? 'selected' : ''}>طنجة</option>
                            <option value="أخرى" ${patient.city && !['الدار البيضاء', 'الرباط', 'فاس', 'مراكش', 'طنجة'].includes(patient.city) ? 'selected' : ''}>أخرى</option>
                        </select>
                        ${patient.city && !['الدار البيضاء', 'الرباط', 'فاس', 'مراكش', 'طنجة', 'أخرى'].includes(patient.city) ? 
                            `<input type="text" id="other_city" class="form-control mt-2" value="${patient.city}" ${isViewMode ? 'readonly' : ''} placeholder="اسم المدينة">` : ''}
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="disease">المرض</label>
                    <input type="text" id="disease" class="form-control" 
                           value="${patient.disease || ''}" 
                           ${isViewMode ? 'readonly' : ''}>
                </div>
                
                <div class="form-row">
                    <div class="form-group">
                        <label for="priority_level">مستوى الأولوية</label>
                        <select id="priority_level" class="form-control" ${isViewMode ? 'disabled' : ''}>
                            <option value="urgent" ${patient.priority_level === 'urgent' ? 'selected' : ''}>عاجل</option>
                            <option value="high" ${patient.priority_level === 'high' ? 'selected' : ''}>مرتفع</option>
                            <option value="medium" ${patient.priority_level === 'medium' ? 'selected' : ''}>متوسط</option>
                            <option value="low" ${patient.priority_level === 'low' ? 'selected' : ''}>منخفض</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="status">حالة المريض</label>
                        <select id="status" class="form-control">
                            <option value="active" ${patient.status === 'active' ? 'selected' : ''}>نشط</option>
                            <option value="inactive" ${patient.status === 'inactive' ? 'selected' : ''}>غير نشط</option>
                            <option value="pending" ${patient.status === 'pending' ? 'selected' : ''}>قيد الانتظار</option>
                            <option value="helped" ${patient.status === 'helped' ? 'selected' : ''}>تمت المساعدة</option>
                            <option value="rejected" ${patient.status === 'rejected' ? 'selected' : ''}>مرفوض</option>
                        </select>
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="notes">ملاحظات</label>
                    <textarea id="notes" class="form-control" rows="3" 
                              ${isViewMode ? 'readonly' : ''}>${patient.notes || ''}</textarea>
                </div>
                
                ${!isViewMode ? `
                    <div class="form-actions">
                        <button type="button" class="btn btn-secondary" onclick="closeModal()">إلغاء</button>
                        <button type="submit" class="btn btn-primary">
                            ${mode === 'edit' ? 'حفظ التغييرات' : 'إضافة مريض'}
                        </button>
                    </div>
                ` : ''}
            </form>
        </div>
    `;
    
    showModal(modalContent);
}

async function handlePatientSubmit(event, patientId = null) {
    event.preventDefault();
    
    const formData = {
        full_name: document.getElementById('full_name').value,
        age: parseInt(document.getElementById('age').value) || 0,
        gender: document.getElementById('gender').value,
        phone: document.getElementById('phone').value,
        city: document.getElementById('city').value === 'أخرى' ? 
              document.getElementById('other_city')?.value || '' : 
              document.getElementById('city').value,
        disease: document.getElementById('disease').value,
        priority_level: document.getElementById('priority_level').value,
        status: document.getElementById('status')?.value || 'active',
        notes: document.getElementById('notes').value
    };
    
    try {
        app.showLoader(patientId ? 'جاري تحديث بيانات المريض...' : 'جاري إضافة المريض...');
        
        let result;
        if (patientId) {
            result = await app.putData(`/patients/${patientId}`, formData);
        } else {
            result = await app.postData('/patients', formData);
        }
        
        app.showToast(result.message || 'تم الحفظ بنجاح', 'success');
        closeModal();
        loadPatients(); // إعادة تحميل القائمة
        
    } catch (error) {
        console.error('Error saving patient:', error);
        app.showToast(error.message || 'فشل حفظ البيانات', 'error');
    } finally {
        app.hideLoader();
    }
}

function showAddPatientModal() {
    showPatientModal(null, 'add');
}

function addFilterOptions() {
    // Add dropdowns for priority_level and status filters
    const priorityFilter = document.createElement('select');
    priorityFilter.id = 'filter-priority';
    priorityFilter.innerHTML = `
        <option value="">كل المستويات</option>
        <option value="urgent">عاجل</option>
        <option value="high">مرتفع</option>
        <option value="medium">متوسط</option>
        <option value="low">منخفض</option>
    `;

    const statusFilter = document.createElement('select');
    statusFilter.id = 'filter-status';
    statusFilter.innerHTML = `
        <option value="">كل الحالات</option>
        <option value="active">نشط</option>
        <option value="pending">قيد الانتظار</option>
        <option value="helped">تمت المساعدة</option>
        <option value="rejected">مرفوض</option>
    `;

    document.getElementById('filters-container').appendChild(priorityFilter);
    document.getElementById('filters-container').appendChild(statusFilter);
}

addFilterOptions();

// Adding responsive design and interactive charts
function initializeCharts() {
    const ctx = document.getElementById('donationsChart').getContext('2d');
    new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['January', 'February', 'March', 'April', 'May'],
            datasets: [{
                label: 'Monthly Donations',
                data: [1200, 1900, 3000, 5000, 2000],
                backgroundColor: 'rgba(75, 192, 192, 0.2)',
                borderColor: 'rgba(75, 192, 192, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                },
                title: {
                    display: true,
                    text: 'Donations Overview'
                }
            }
        }
    });
}

document.addEventListener('DOMContentLoaded', () => {
    initializeCharts();
});

// Adding advanced filters and live updates
function applyFilters() {
    const priorityFilter = document.getElementById('filter-priority').value;
    const statusFilter = document.getElementById('filter-status').value;

    // Fetch filtered data
    fetch(`/api/patients?priority=${priorityFilter}&status=${statusFilter}`)
        .then(response => response.json())
        .then(data => {
            updateDashboard(data);
        })
        .catch(error => console.error('Error applying filters:', error));
}

function updateDashboard(data) {
    // Update the dashboard with new data
    const dashboardContainer = document.getElementById('dashboard-container');
    dashboardContainer.innerHTML = '';

    data.forEach(item => {
        const div = document.createElement('div');
        div.className = 'dashboard-item';
        div.innerHTML = `<h3>${item.name}</h3><p>${item.details}</p>`;
        dashboardContainer.appendChild(div);
    });
}

document.getElementById('apply-filters-btn').addEventListener('click', applyFilters);

// تصدير دوال للاستخدام من HTML
window.loadDonors = loadDonors;
window.changePage = changePage;
window.viewDonorDetails = viewDonorDetails;
window.editDonor = editDonor;
window.deleteDonor = deleteDonor;
window.showAddDonorModal = showAddDonorModal;
window.closeModal = closeModal;
window.loadPatients = loadPatients;
window.changePatientPage = changePatientPage;
window.viewPatientDetails = viewPatientDetails;
window.editPatient = editPatient;
window.deletePatient = deletePatient;
window.showAddPatientModal = showAddPatientModal;
