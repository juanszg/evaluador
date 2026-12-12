// Registro grupal de tareas; cada tarea queda como una calificación individual
// dentro del parámetro configurado para la materia y el parcial seleccionados.
function renderTaskManager() {
  const subjectSelect = $('taskManagerSubject');
  const partialSelect = $('taskManagerPartial');
  const parameterSelect = $('taskManagerParameter');
  const rosterBox = $('taskManagerRoster');
  if (!subjectSelect || !partialSelect || !parameterSelect || !rosterBox) return;

  const previousSubject = subjectSelect.value;
  const subjectId = subjects.some(subject => subject.id === previousSubject)
    ? previousSubject
    : subjects.some(subject => subject.id === selectedSubjectId) ? selectedSubjectId : (subjects[0]?.id || '');
  subjectSelect.innerHTML = subjects.length
    ? subjects.map(subject => `<option value="${esc(subject.id)}">${esc(subject.name)}</option>`).join('')
    : '<option value="">Crea una materia primero</option>';
  subjectSelect.value = subjectId;

  const previousPartial = partialSelect.value;
  const partialId = academicPartials.some(part => part.id === previousPartial) ? previousPartial : (academicPartials[0]?.id || '');
  partialSelect.innerHTML = academicPartials.length
    ? academicPartials.map(part => `<option value="${esc(part.id)}">${esc(part.name)}</option>`).join('')
    : '<option value="">Crea un parcial primero</option>';
  partialSelect.value = partialId;

  const part = academicPartials.find(item => item.id === partialId);
  const taskParams = part && subjectId
    ? getPartParams(part, subjectId).filter(isTaskManagerParam)
    : [];
  const previousParam = parameterSelect.value;
  parameterSelect.innerHTML = taskParams.length
    ? taskParams.map(param => `<option value="${esc(param.id)}">${esc(param.name)}</option>`).join('')
    : '<option value="">Crea Tareas, Cuaderno o Trabajos</option>';
  parameterSelect.value = taskParams.some(param => param.id === previousParam) ? previousParam : (taskParams[0]?.id || '');

  const param = taskParams.find(item => item.id === parameterSelect.value);
  const weightInfo = $('taskManagerWeightInfo');
  if (!subjects.length || !academicPartials.length) {
    rosterBox.innerHTML = '<div class="empty">Primero crea una materia y al menos un parcial.</div>';
  } else if (!param) {
    rosterBox.innerHTML = '<div class="empty">Todavía no hay un parámetro disponible. Puedes crearlo aquí con “Crear parámetro” o abrir la configuración de materia y parcial.</div>';
  } else {
    const members = roster.filter(student => (subjects.find(subject => subject.id === subjectId)?.studentIds || []).includes(student.id))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
    const retained = new Map([...rosterBox.querySelectorAll('[data-task-student]')].map(row => [row.dataset.taskStudent, {
      delivered: row.querySelector('.task-complete-input')?.checked,
      note: row.querySelector('.task-observation-input')?.value
    }]));
    rosterBox.innerHTML = members.length ? `<div class="task-roster-head"><span>Alumno</span><span>Entregó esta tarea</span><span>Observaciones</span></div>${members.map(student => {
      const saved = retained.get(String(student.id));
      return `<div class="task-roster-row" data-task-student="${esc(student.id)}"><span class="task-roster-name"><span class="avatar ${selectGenderClass(student.gender)}">${avatarEmoji(student.gender)}</span><b>${esc(student.name)}</b></span><label class="task-complete-toggle"><input class="task-complete-input" type="checkbox" ${saved?.delivered ? 'checked' : ''} aria-label="${saved?.delivered ? 'Entregó' : 'No entregó'} la tarea ${esc(titleTextForTask())} ${esc(student.name)}"><span class="task-checkmark" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.2 4.2L19 7"/></svg></span><span class="task-complete-label">Entregó</span></label><div class="field"><label class="visually-hidden" for="task-note-${esc(student.id)}">Observaciones de ${esc(student.name)}</label><input id="task-note-${esc(student.id)}" class="task-observation-input" placeholder="Observación opcional" value="${esc(saved?.note ?? '')}" aria-label="Observaciones de ${esc(student.name)}"></div></div>`;
    }).join('')}` : '<div class="empty">No hay alumnos inscritos en esta materia.</div>';
    if ($('taskManagerSummary')) $('taskManagerSummary').textContent = `${members.length} alumno(s) inscritos · ${taskBatchesFor(subjectId, partialId, param.id).length} actividades acumuladas. Cada nueva actividad cuenta como una unidad del promedio.`;
  }

  if (weightInfo) {
    weightInfo.innerHTML = param
      ? `<b>${esc(param.name)}</b> · vale ${Number(param.weight || 0).toFixed(1)}% del parcial. El promedio se calcula con las actividades agregadas; una actividad sin entregar cuenta como 0.`
      : 'Puedes usar los parámetros Tareas, Cuaderno o Trabajos.';
  }
  const historyTitle = $('taskManagerHistoryTitle');
  if (historyTitle) historyTitle.textContent = param ? `${param.name} registrados` : 'Actividades registradas';
  renderTaskManagerHistory();
  renderTaskParameterCount();
}

function activityOverviewKind(record) {
  const name = normalizeName(`${record.categoryName || ''} ${record.categoryId || ''}`);
  if (name.includes('examen')) return 'examen';
  if (name.includes('cuaderno')) return 'cuaderno';
  if (name.includes('trabaj')) return 'trabajo';
  if (name.includes('tarea')) return 'tarea';
  return 'otros';
}

let activityOverviewFrame = null;

function scheduleActivityOverview() {
  if ($('panel-activity')?.hidden || activityOverviewFrame !== null) return;
  activityOverviewFrame = requestAnimationFrame(renderActivityOverview);
}

function renderActivityOverview() {
  if (activityOverviewFrame !== null) {
    cancelAnimationFrame(activityOverviewFrame);
    activityOverviewFrame = null;
  }
  const results = $('activityOverviewResults');
  if (!results) return;
  const subjectSelect = $('activityOverviewSubject');
  const partialSelect = $('activityOverviewPartial');
  const oldSubject = subjectSelect.value, oldPartial = partialSelect.value;
  subjectSelect.innerHTML = '<option value="">Todas las materias</option>' + subjects.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
  partialSelect.innerHTML = '<option value="">Todos los parciales</option>' + academicPartials.map(item => `<option value="${esc(item.id)}">${esc(item.name)}</option>`).join('');
  subjectSelect.value = subjects.some(item => String(item.id) === oldSubject) ? oldSubject : '';
  partialSelect.value = academicPartials.some(item => String(item.id) === oldPartial) ? oldPartial : '';
  const subjectFilter = subjectSelect.value, partialFilter = partialSelect.value;
  const kind = $('activityOverviewCategory').value;
  const query = normalizeName($('activityOverviewSearch').value);
  const view = localStorage.getItem('evalpro-activity-overview-view') || 'table';
  const toggle = $('activityOverviewViewToggle');
  toggle.textContent = view === 'table' ? 'Vista de tarjetas' : 'Vista de tabla';
  toggle.setAttribute('aria-pressed', String(view === 'cards'));
  const subjectsById = new Map(subjects.map(item => [String(item.id), item.name]));
  const partialsById = new Map(academicPartials.map(item => [String(item.id), item.name]));
  const subjectsByName = new Map();
  for (const subject of subjects) {
    const name = normalizeName(subject.name);
    if (!subjectsByName.has(name)) subjectsByName.set(name, subject);
  }
  const entries = [];
  roster.forEach(student => (student.records || []).forEach(record => {
    if (record.taskRemoved) return;
    const category = activityOverviewKind(record);
    if (kind && category !== kind) return;
    const partialId = String(record.partialId || '');
    if (partialFilter && partialId !== partialFilter) return;
    const title = record.title || 'Actividad';
    const inferredSubject = category === 'examen' && !record.subjectId ? subjectsByName.get(normalizeName(title)) : null;
    const subjectId = String(record.subjectId || inferredSubject?.id || '');
    if (subjectFilter && subjectId !== subjectFilter) return;
    const subjectName = record.subjectName || subjectsById.get(subjectId) ||
      (category === 'examen' ? subjectsByName.get(normalizeName(title))?.name : '') || 'Materia sin especificar';
    if (query && !normalizeName(`${student.name} ${title} ${subjectName} ${record.categoryName || ''}`).includes(query)) return;
    const score = Number(record.score), max = Number(record.max);
    let grade = 'S/R';
    if (Number.isFinite(score) && Number.isFinite(max) && max > 0) {
      grade = record.tasksTotal ? `${record.tasksDelivered ?? 0}/${record.tasksTotal}` : record.scoreUnit === 'partial-percent' ? `${score.toFixed(1)}% del parcial` : `${score.toFixed(2)} / ${max.toFixed(2)}`;
    }
    entries.push({student:student.name,subject:subjectName,partial:partialsById.get(partialId) || 'Sin parcial',category:record.categoryName || 'Actividad',kind,title,date:record.date || 'Sin fecha',grade,note:record.note || ''});
  }));
  entries.sort((a,b)=>a.subject.localeCompare(b.subject,'es')||a.student.localeCompare(b.student,'es')||a.date.localeCompare(b.date,'es')||a.title.localeCompare(b.title,'es'));
  entries.forEach(item => { const number = item.partial.match(/\d+/); item.partialLabel = number ? number[0] : item.partial; });
  $('activityOverviewSummary').textContent = `${entries.length} registro(s) · ${new Set(entries.map(item=>item.student)).size} alumno(s) · ${subjectSelect.value ? subjectsById.get(subjectSelect.value) : 'Todas las materias'}`;
  if (!entries.length) { results.innerHTML = '<div class="empty">No hay actividades que coincidan con estos filtros.</div>'; return; }
  if (view === 'cards') {
    results.innerHTML = `<div class="activity-overview-cards">${entries.map(item=>`<article class="activity-overview-item"><header><span class="activity-overview-type type-${item.kind}">${esc(item.category)}</span><time>${esc(item.date)}</time></header><h4>${esc(item.title)}</h4><p class="activity-overview-student">${esc(item.student)}</p><div class="activity-overview-meta"><span>${esc(item.subject)}</span><span class="activity-overview-partial" aria-label="Parcial ${esc(item.partialLabel)}">${esc(item.partialLabel)}</span><b>${esc(item.grade)}</b></div>${item.note?`<p class="activity-overview-note">${esc(item.note)}</p>`:''}</article>`).join('')}</div>`;
  } else {
    const rows = entries.map(item => `
      <tr>
        <td><strong>${esc(item.student)}</strong><small>${esc(item.subject)}</small></td>
        <td>
          <strong>${esc(item.title)}</strong>
          <div class="activity-table-meta">
            <span class="activity-overview-type type-${item.kind}">${esc(item.category)}</span>
            <small>${esc(item.date)}</small>
          </div>
        </td>
        <td class="activity-table-period">${esc(item.partial)}</td>
        <td><span class="activity-table-grade">${esc(item.grade)}</span></td>
        <td class="activity-table-note">${esc(item.note || '—')}</td>
      </tr>`).join('');
    results.innerHTML = `
      <div class="activity-overview-table-wrap" tabindex="0" role="region" aria-label="Tabla de actividades">
        <table class="activity-overview-table" aria-label="Actividades registradas">
          <thead><tr><th scope="col">Alumno y materia</th><th scope="col">Actividad</th><th scope="col">Parcial</th><th scope="col">Resultado</th><th scope="col">Observaciones</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>`;
  }
}

function toggleActivityOverviewView() {
  localStorage.setItem('evalpro-activity-overview-view',localStorage.getItem('evalpro-activity-overview-view')==='cards'?'table':'cards');
  renderActivityOverview();
}

function printActivityOverview() {
  const savedView = localStorage.getItem('evalpro-activity-overview-view') || 'table';
  localStorage.setItem('evalpro-activity-overview-view', 'table');
  renderActivityOverview();
  document.body.classList.add('printing-activity-overview');
  const cleanup=()=>{document.body.classList.remove('printing-activity-overview');localStorage.setItem('evalpro-activity-overview-view',savedView);renderActivityOverview();};
  window.addEventListener('afterprint',cleanup,{once:true});
  window.print();
  setTimeout(cleanup,1500);
}

function isTaskManagerParam(param) {
  const name = normalizeName(param?.name || '');
  return name.includes('tarea') || name.includes('cuaderno') || name.includes('trabaj');
}

function toggleTaskParameterCreator() {
  const creator = $('taskParameterCreator');
  if (!creator) return;
  creator.hidden = !creator.hidden;
  if (!creator.hidden) creator.querySelector('select')?.focus();
}

function openTaskParameterConfig() {
  const subjectId = $('taskManagerSubject')?.value;
  const partialId = $('taskManagerPartial')?.value;
  const tab = document.querySelector('.folder-tab[data-tab="activity"]');
  if (tab && !tab.classList.contains('active')) switchTab(tab);
  if (subjectId && $('configSubject')) selectConfigSubject(subjectId);
  if (partialId && $('partialSelector')) selectPartial(partialId);
  $('bookConfig')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function createTaskAssessmentParam() {
  const subjectId = $('taskManagerSubject')?.value;
  const partialId = $('taskManagerPartial')?.value;
  const subject = subjects.find(item => item.id === subjectId);
  const part = academicPartials.find(item => item.id === partialId);
  const name = $('taskNewCategory')?.value || 'Tareas';
  const weight = Number($('taskNewWeight')?.value);
  if (!subject || !part) return toast('Selecciona una materia y un parcial antes de crear el parámetro.');
  if (!Number.isFinite(weight) || weight < 0 || weight > 100) return toast('El porcentaje debe estar entre 0 y 100.');
  const params = getPartParams(part, subject.id);
  if (params.some(param => normalizeName(param.name) === normalizeName(name))) {
    $('taskManagerParameter').value = params.find(param => normalizeName(param.name) === normalizeName(name))?.id || '';
    $('taskParameterCreator').hidden = true;
    renderTaskManager();
    return toast(`El parámetro ${name} ya existe para esta materia y parcial.`);
  }
  const currentTotal = params.reduce((sum, param) => sum + (Number(param.weight) || 0), 0);
  if (currentTotal + weight > 100.001) return toast(`Con ese valor la ponderación llegaría a ${(currentTotal + weight).toFixed(1)}%. Reduce otros parámetros o crea este parámetro con 0% y ajusta los pesos en configuración.`);
  const created = { id: makeId(), name, weight, max: 10 };
  params.push(created);
  part.subjectParams[subject.id] = params;
  writeStore('evalpro-partials-v1', academicPartials);
  writeStore('evalpro-book-params-v1', params);
  if (currentPartial()?.id === part.id && selectedConfigSubjectId === subject.id) {
    bookParams = params;
    renderBookParams();
  }
  $('taskParameterCreator').hidden = true;
  renderTaskManager();
  $('taskManagerParameter').value = created.id;
  renderTaskManager();
  renderRoster();
  toast(`Parámetro ${name} creado para ${subject.name} · ${part.name}.`);
}

function titleTextForTask() { return $('taskManagerTitle')?.value.trim() || 'nueva'; }

function taskBatchesFor(subjectId, partialId, categoryId) {
  const batches = new Map();
  for (const student of roster) for (const record of student.records || []) {
    if (record.subjectId !== subjectId || record.partialId !== partialId || record.categoryId !== categoryId) continue;
    const key = record.taskBatchId || `legacy:${record.title || ''}:${record.date || ''}`;
    if (!batches.has(key)) batches.set(key, { id: key, record, records: [] });
    batches.get(key).records.push({ student, record });
  }
  return [...batches.values()].sort((a, b) => (Number(a.record.taskCreatedAt) || Date.parse(a.record.date) || 0) - (Number(b.record.taskCreatedAt) || Date.parse(b.record.date) || 0) || String(a.record.title || '').localeCompare(String(b.record.title || '')));
}

let taskHistoryFocusStudentId=null;
function toggleTaskStudentFocus(studentId){taskHistoryFocusStudentId=String(taskHistoryFocusStudentId)===String(studentId)?null:String(studentId);renderTaskManagerHistory()}
function renderTaskManagerHistory() {
  const history = $('taskManagerHistory');
  if (!history) return;
  const subjectId = $('taskManagerSubject')?.value;
  const partialId = $('taskManagerPartial')?.value;
  const categoryId = $('taskManagerParameter')?.value;
  const batches = taskBatchesFor(subjectId, partialId, categoryId);
  const members = roster.filter(student => (subjects.find(subject => subject.id === subjectId)?.studentIds || []).includes(student.id)).sort((a, b) => a.name.localeCompare(b.name, 'es'));
  const cardView = localStorage.getItem('evalpro-task-history-card-view') === 'true';
  const viewButton = $('taskHistoryViewToggle');
  if (viewButton) { viewButton.setAttribute('aria-pressed', String(cardView)); viewButton.querySelector('span').textContent = cardView ? 'Vista de lista' : 'Vista de tarjetas'; }
  if (cardView) { renderTaskHistoryCards(history, batches, members, subjectId, partialId, categoryId); return; }
  history.innerHTML = members.length ? `<div class="task-history-table-wrap ${taskHistoryFocusStudentId?'task-history-focused':''}"><table class="task-history-table"><thead><tr><th>Alumno</th>${batches.map(batch => `<th title="${esc(batch.record.date || '')}"><span class="task-history-column-head"><span>${esc(batch.record.title || 'Tarea')}</span><span class="task-history-column-actions"><button type="button" class="task-delete-icon" title="Editar nombre de actividad" aria-label="Editar ${esc(batch.record.title || 'actividad')}" onclick="renameTaskBatch('${esc(batch.id)}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5 4 16.5ZM14 6.5l3.5 3.5"/></svg></button><button type="button" class="task-delete-icon task-delete-column" title="Eliminar esta actividad de todo el grupo" aria-label="Eliminar ${esc(batch.record.title || 'actividad')} de todos los alumnos" onclick="deleteTaskBatch('${esc(batch.id)}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m3 4v5m6-5v5"/></svg></button></span></span><small>${esc(batch.record.date || '')}</small></th>`).join('')}<th>Promedio</th></tr></thead><tbody>${members.map(student => {
    const cells = batches.map(batch => {
      const entry = batch.records.find(item => item.student.id === student.id)?.record;
      const activeEntry = entry && !entry.taskRemoved ? entry : null;
      const score = activeEntry ? (Number(activeEntry.tasksDelivered) > 0 ? 1 : 0) : 'S/R';
      return `<td class="${score === 1 ? 'task-history-done' : 'task-history-missing'}" title="${activeEntry ? esc(activeEntry.note || '') : 'Sin registro'}"><button type="button" class="task-history-score" onclick="toggleTaskBatchScore('${esc(batch.id)}','${esc(student.id)}')" aria-label="${esc(student.name)} · ${esc(batch.record.title || 'actividad')}: ${score}. Clic para cambiar">${score === 'S/R' ? 'S/R' : `${score}/1`}</button></td>`;
    }).join('');
    const param = academicPartials.find(part => part.id === partialId) && getPartParams(academicPartials.find(part => part.id === partialId), subjectId).find(item => item.id === categoryId);
    const grade = param ? categoryGrade(student, subjectId, academicPartials.find(part => part.id === partialId), param) : null;
    const studentHasTasks = batches.some(batch => batch.records.some(item => item.student.id === student.id && !item.record.taskRemoved));
    const rowAction = studentHasTasks ? `<button type="button" class="task-delete-icon" title="Eliminar la última actividad de ${esc(student.name)}" aria-label="Eliminar la última actividad registrada de ${esc(student.name)}" onclick="deleteLatestStudentTask('${esc(student.id)}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m3 4v5m6-5v5"/></svg></button>` : '';
    return `<tr class="${taskHistoryFocusStudentId===String(student.id)?'task-focus-row':''}"><th scope="row"><span class="task-history-student"><button type="button" class="task-focus-name" aria-pressed="${taskHistoryFocusStudentId===String(student.id)}" onclick="toggleTaskStudentFocus('${esc(student.id)}')">${esc(student.name)}</button>${rowAction}</span></th>${cells}<td class="task-history-average">${grade === null ? 'S/R' : `${grade.toFixed(2)} / 10`}</td></tr>`;
  }).join('')}</tbody></table></div>` : '<div class="empty">No hay alumnos inscritos en esta materia.</div>';
}

function toggleTaskHistoryView() {
  const cards = localStorage.getItem('evalpro-task-history-card-view') !== 'true';
  localStorage.setItem('evalpro-task-history-card-view', String(cards));
  renderTaskManagerHistory();
}

function shortTaskStudentName(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0]} ${parts[1][0].toUpperCase()}.` : (parts[0] || 'Alumno');
}

function renderTaskHistoryCards(history, batches, members, subjectId, partialId, categoryId) {
  if (!members.length) { history.innerHTML = '<div class="empty">No hay alumnos inscritos en esta materia.</div>'; return; }
  if (!batches.length) { history.innerHTML = '<div class="empty">Todavía no hay actividades registradas para este parámetro.</div>'; return; }
  history.innerHTML = `<div class="task-history-cards ${taskHistoryFocusStudentId?'task-history-focused':''}">${batches.map(batch => `<article class="task-activity-card"><header class="task-activity-card-head"><div><h5>${esc(batch.record.title || 'Actividad')}</h5><time>${esc(batch.record.date || 'Sin fecha')}</time></div><div class="task-activity-card-actions"><button type="button" class="task-delete-icon" title="Editar nombre" aria-label="Editar ${esc(batch.record.title || 'actividad')}" onclick="renameTaskBatch('${esc(batch.id)}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 16.5-.8 4.3 4.3-.8L19 8.5 15.5 5 4 16.5ZM14 6.5l3.5 3.5"/></svg></button><button type="button" class="task-delete-icon" title="Eliminar actividad de todo el grupo" aria-label="Eliminar ${esc(batch.record.title || 'actividad')}" onclick="deleteTaskBatch('${esc(batch.id)}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m3 4v5m6-5v5"/></svg></button></div></header><div class="task-activity-students">${members.map(student => { const record = batch.records.find(item => String(item.student.id) === String(student.id))?.record; const active = record && !record.taskRemoved ? record : null; const delivered = Boolean(active && Number(active.tasksDelivered) > 0); return `<div class="task-activity-student ${taskHistoryFocusStudentId===String(student.id)?'task-focus-row':''} ${taskHistoryFocusStudentId&&taskHistoryFocusStudentId!==String(student.id)?'task-focus-dim':''}"><button type="button" class="task-activity-student-name task-focus-name" title="Enfocar ${esc(student.name)}" aria-pressed="${taskHistoryFocusStudentId===String(student.id)}" onclick="toggleTaskStudentFocus('${esc(student.id)}')">${esc(shortTaskStudentName(student.name))}</button><button type="button" class="task-activity-delivery ${active ? (delivered ? 'is-delivered' : 'is-missing') : 'is-unregistered'}" onclick="toggleTaskBatchScore('${esc(batch.id)}','${esc(student.id)}')" aria-pressed="${delivered}" aria-label="${esc(student.name)} · ${esc(batch.record.title || 'actividad')}: ${active ? (delivered ? '1 de 1 entregada' : '0 de 1 entregada') : 'sin registro'}"><span class="task-activity-checkbox" aria-hidden="true">${delivered ? '✓' : ''}</span><b>${active ? `${delivered ? 1 : 0}/1` : 'S/R'}</b></button>${active ? `<button type="button" class="task-delete-icon task-activity-remove" title="Quitar esta actividad de ${esc(student.name)}" aria-label="Quitar actividad de ${esc(student.name)}" onclick="deleteTaskBatchForStudent('${esc(batch.id)}','${esc(student.id)}')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m3 4v5m6-5v5"/></svg></button>` : '<span class="task-activity-remove-placeholder"></span>'}</div>`; }).join('')}</div></article>`).join('')}</div>`;
}

function deleteTaskBatchForStudent(batchId, studentId) {
  const subjectId = $('taskManagerSubject')?.value, partialId = $('taskManagerPartial')?.value, categoryId = $('taskManagerParameter')?.value;
  const batch = taskBatchesFor(subjectId, partialId, categoryId).find(item => String(item.id) === String(batchId));
  const student = roster.find(item => String(item.id) === String(studentId));
  const record = batch?.records.find(item => String(item.student.id) === String(studentId))?.record;
  if (!batch || !student || !record || record.taskRemoved) return;
  if (!confirm(`¿Quitar “${batch.record.title || 'Actividad'}” del registro de ${student.name}?`)) return;
  Object.assign(record, {taskRemoved:true,tasksDelivered:0,tasksTotal:1,score:0,max:0});
  writeStore('evalpro-roster-v1', roster); renderTaskManager(); renderRoster();
  if (typeof refreshGroupActivityEditor === 'function') refreshGroupActivityEditor();
}

function renameTaskBatch(batchId) {
  const batch = taskBatchesFor($('taskManagerSubject')?.value, $('taskManagerPartial')?.value, $('taskManagerParameter')?.value).find(item => String(item.id) === String(batchId));
  if (!batch) return toast('No se encontró esa actividad.');
  const title = prompt('Nuevo nombre para la actividad:', batch.record.title || '');
  if (title === null) return;
  const clean = title.trim();
  if (!clean) return toast('El nombre de la actividad no puede quedar vacío.');
  batch.records.forEach(({record}) => { record.title = clean; });
  writeStore('evalpro-roster-v1', roster);
  renderTaskManager(); renderRoster();
  if (typeof refreshGroupActivityEditor === 'function') refreshGroupActivityEditor();
  toast('Nombre de actividad actualizado.');
}

function toggleTaskBatchScore(batchId, studentId) {
  const batch = taskBatchesFor($('taskManagerSubject')?.value, $('taskManagerPartial')?.value, $('taskManagerParameter')?.value).find(item => String(item.id) === String(batchId));
  if (!batch) return toast('No se encontró esa actividad.');
  const student = roster.find(item => String(item.id) === String(studentId));
  if (!student) return;
  let record = batch.records.find(item => String(item.student.id) === String(studentId))?.record;
  if (!record) { record = {...batch.record, id: makeId(), taskBatchId: batch.id, subjectId: $('taskManagerSubject').value, partialId: $('taskManagerPartial').value, categoryId: $('taskManagerParameter').value}; student.records = student.records || []; student.records.push(record); }
  const delivered = record.taskRemoved || Number(record.tasksDelivered) === 0 ? 1 : 0;
  Object.assign(record, {taskRemoved: false, tasksDelivered: delivered, tasksTotal: 1, score: delivered ? 10 : 0, max: 10});
  writeStore('evalpro-roster-v1', roster);
  renderTaskManager(); renderRoster();
  if (typeof renderProfile === 'function') renderProfile();
  if (typeof refreshGroupActivityEditor === 'function') refreshGroupActivityEditor();
}

function deleteLatestStudentTask(studentId) {
  const subjectId = $('taskManagerSubject')?.value;
  const partialId = $('taskManagerPartial')?.value;
  const categoryId = $('taskManagerParameter')?.value;
  const student = roster.find(item => String(item.id) === String(studentId));
  const latestBatch = taskBatchesFor(subjectId, partialId, categoryId).reverse()
    .find(batch => batch.records.some(item => String(item.student.id) === String(studentId) && !item.record.taskRemoved));
  const entry = latestBatch?.records.find(item => String(item.student.id) === String(studentId) && !item.record.taskRemoved);
  if (!student || !entry) return toast('Este alumno no tiene una actividad que se pueda quitar.');
  if (!confirm(`¿Eliminar “${entry.record.title}” del registro de ${student.name}? Las demás tareas del alumno se conservarán.`)) return;
  Object.assign(entry.record, { taskRemoved: true, tasksDelivered: 0, tasksTotal: 1, score: 0, max: 0 });
  writeStore('evalpro-roster-v1', roster);
  renderTaskManager();
  renderRoster();
  if (typeof refreshGroupActivityEditor === 'function') refreshGroupActivityEditor();
  toast(`Se quitó “${entry.record.title}” del registro de ${student.name}.`);
}

function deleteTaskBatch(batchId) {
  const subjectId = $('taskManagerSubject')?.value;
  const partialId = $('taskManagerPartial')?.value;
  const categoryId = $('taskManagerParameter')?.value;
  const batch = taskBatchesFor(subjectId, partialId, categoryId).find(item => String(item.id) === String(batchId));
  if (!batch) return toast('No se encontró esa columna de actividad.');
  const title = batch.record.title || 'Actividad';
  if (!confirm(`¿Eliminar “${title}” de todos los alumnos de esta materia y parcial? Se borrará toda la columna y sus calificaciones.`)) return;
  const recordIds = new Set(batch.records.map(item => `${item.student.id}::${item.record.id}`));
  for (const student of roster) student.records = (student.records || []).filter(record => !recordIds.has(`${student.id}::${record.id}`));
  writeStore('evalpro-roster-v1', roster);
  renderTaskManager();
  renderRoster();
  if (typeof refreshGroupActivityEditor === 'function') refreshGroupActivityEditor();
  toast(`Se eliminó “${title}” de todos los alumnos.`);
}

function renderTaskParameterCount() {
  const box = $('taskParameterCount');
  if (!box) return;
  const subjectId = $('recordSubject')?.value;
  const partialId = $('recordPartial')?.value;
  const categoryId = $('recordCategory')?.value;
  const subject = subjects.find(item => item.id === subjectId);
  const part = academicPartials.find(item => item.id === partialId);
  const param = part && subject ? getPartParams(part, subject.id).find(item => item.id === categoryId) : null;
  const isManagedParam = isTaskManagerParam(param);
  box.hidden = !isManagedParam;
  if (!isManagedParam) return;
  const batches = taskBatchesFor(subjectId, partialId, categoryId);
  const student = roster.find(item => item.id === $('recordStudent')?.value);
  const grade = student ? categoryGrade(student, subjectId, part, param) : null;
  box.innerHTML = `<strong>Configuración de ${esc(param.name)}</strong><span>${batches.length} actividad(es) registradas en <b>${esc(subject?.name || 'esta materia')}</b> · <b>${esc(part?.name || 'este parcial')}</b>. El total se determina automáticamente al agregarlas.</span>${student ? `<small>${grade === null ? 'Este alumno aún no tiene actividades registradas.' : `Promedio acumulado: ${grade.toFixed(2)} / 10.`}</small>` : '<small>Selecciona un alumno para ver su promedio acumulado.</small>'}`;
}

function saveGroupTask() {
  const subjectId = $('taskManagerSubject')?.value;
  const partialId = $('taskManagerPartial')?.value;
  const subject = subjects.find(item => item.id === subjectId);
  const part = academicPartials.find(item => item.id === partialId);
  const param = subject && part ? getPartParams(part, subject.id).find(item => item.id === $('taskManagerParameter')?.value) : null;
  const title = $('taskManagerTitle')?.value.trim();
  const date = $('taskManagerDate')?.value || today();
  if (!subject || !part) return toast('Selecciona una materia y un parcial.');
  if (!param || !isTaskManagerParam(param)) return toast('Selecciona un parámetro de Tareas, Cuaderno o Trabajos.');
  if (!title) return toast('Escribe el nombre de la actividad.');
  const members = roster.filter(student => (subject.studentIds || []).includes(student.id));
  if (!members.length) return toast('Esta materia todavía no tiene alumnos inscritos.');

  const batchId = makeId();
  for (const student of members) {
    const row = $('taskManagerRoster').querySelector(`[data-task-student="${CSS.escape(String(student.id))}"]`);
    if (!row?.querySelector('.task-complete-input')) return toast(`No se encontró el estado de la tarea para ${student.name}.`);
  }

  const records = [];
  for (const student of members) {
    const row = $('taskManagerRoster').querySelector(`[data-task-student="${CSS.escape(String(student.id))}"]`);
    const delivered = row.querySelector('.task-complete-input').checked ? 1 : 0;
    const total = 1;
    const note = row.querySelector('.task-observation-input').value.trim();
    student.records = student.records || [];
    student.records.push({
      id: makeId(), taskBatchId: batchId, taskCreatedAt: Date.now(), partialId: part.id, subjectId: subject.id,
      subjectName: subject.name, categoryId: param.id, categoryName: param.name,
      title, date, score: delivered / total * 10, max: 10,
      tasksDelivered: delivered, tasksTotal: total, note
    });
    records.push(student.records[student.records.length - 1]);
  }
  writeStore('evalpro-roster-v1', roster);
  $('taskManagerTitle').value = '';
  renderTaskManager();
  renderRoster();
  if (typeof refreshGroupActivityEditor === 'function') refreshGroupActivityEditor();
  toast(`“${title}” guardada para ${records.length} alumnos. El promedio del parámetro se actualizó.`);
}

function refreshGroupActivityEditor() {
  const editor = $('groupActivityEditor');
  const body = $('groupActivityTableBody');
  const help = $('groupActivityHelp');
  if (!editor || !body) return;
  const studentId = $('recordStudent')?.value;
  const subjectId = $('recordSubject')?.value;
  const partialId = $('recordPartial')?.value;
  const student = roster.find(item => String(item.id) === String(studentId));
  const part = academicPartials.find(item => item.id === partialId);
  if (!student || !subjectId || !part) {
    editor.hidden = true;
    body.replaceChildren();
    return;
  }
  const title = $('groupActivityTitle');
  if (title) title.textContent = `Actividades grupales · ${student.name}`;
  const batches = recordParams(part, subjectId).filter(isTaskManagerParam)
    .flatMap(param => taskBatchesFor(subjectId, partialId, param.id)
      .map(batch => ({ ...batch, groupCategoryId: param.id, groupCategoryName: param.name })));
  editor.hidden = false;
  if (!batches.length) {
    body.innerHTML = '<tr><td class="group-activity-empty" colspan="6">Todavía no hay actividades grupales registradas para esta materia y parcial.</td></tr>';
    if (help) help.textContent = 'Cuando registres actividades grupales en Cuaderno y seguimiento, aparecerán aquí para llevar el control individual del alumno.';
    return;
  }
  if (help) help.textContent = 'Se muestran sus actividades grupales de Tareas, Cuaderno y Trabajos para esta materia y parcial. Cada fila conserva el título original y los cambios afectan solo a este alumno.';
  body.innerHTML = batches.map(batch => {
    const record = batch.records.find(item => String(item.student.id) === String(student.id))?.record;
    const activeRecord = record && !record.taskRemoved ? record : null;
    const delivered = Boolean(activeRecord && Number(activeRecord.tasksDelivered) > 0);
    const batchId = esc(batch.id);
    const categoryId = esc(batch.groupCategoryId);
    const state = activeRecord ? (delivered ? 'Entregada' : 'Pendiente') : 'Sin registro';
    return `<tr data-group-activity-row="${batchId}" data-group-activity-category="${categoryId}">
      <td class="group-activity-name"><b>${esc(batch.record.title || 'Actividad')}</b></td>
      <td>${esc(batch.groupCategoryName)}</td>
      <td>${esc(batch.record.date || '—')}</td>
      <td><label class="group-activity-complete"><input class="group-activity-delivered" type="checkbox" ${delivered ? 'checked' : ''}><span class="group-activity-check" aria-hidden="true">✓</span><span class="group-activity-state">${state}</span></label></td>
      <td><input class="group-activity-note" type="text" maxlength="240" value="${esc(activeRecord?.note || '')}" placeholder="Observación opcional" aria-label="Observación de ${esc(batch.record.title || 'actividad')} para ${esc(student.name)}"></td>
      <td class="group-activity-actions"><button class="btn btn-sm group-activity-save" type="button" data-group-save title="${activeRecord ? 'Guardar cambios de esta actividad' : 'Agregar esta actividad al alumno'}">${activeRecord ? 'Guardar' : '＋ Agregar'}</button><button class="btn btn-sm btn-danger group-activity-remove" type="button" data-group-remove ${activeRecord ? '' : 'disabled'} aria-label="Quitar ${esc(batch.record.title || 'actividad')} del registro de ${esc(student.name)}" title="Quitar actividad de este alumno"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m3 4v5m6-5v5"/></svg></button></td>
    </tr>`;
  }).join('');
  body.querySelectorAll('[data-group-save]').forEach(button => button.addEventListener('click', () => saveIndividualGroupActivity(button.closest('[data-group-activity-row]'))));
  body.querySelectorAll('[data-group-remove]').forEach(button => button.addEventListener('click', () => deleteIndividualGroupActivity(button.closest('[data-group-activity-row]'))));
}

function saveIndividualGroupActivity(row) {
  const student = roster.find(item => String(item.id) === String($('recordStudent')?.value));
  const subjectId = $('recordSubject')?.value;
  const partialId = $('recordPartial')?.value;
  const categoryId = row?.dataset.groupActivityCategory;
  const batchId = row?.dataset.groupActivityRow;
  const batch = taskBatchesFor(subjectId, partialId, categoryId).find(item => String(item.id) === String(batchId));
  if (!student || !batch) return toast('Selecciona un alumno y una actividad grupal válida.');
  const stored = batch.records.find(item => String(item.student.id) === String(student.id))?.record;
  const delivered = row.querySelector('.group-activity-delivered')?.checked ? 1 : 0;
  const note = row.querySelector('.group-activity-note')?.value.trim() || '';
  if (stored) {
    Object.assign(stored, { taskRemoved: false, tasksDelivered: delivered, tasksTotal: 1, score: delivered ? 10 : 0, max: 10, note });
  } else {
    student.records = student.records || [];
    const source = batch.record;
    student.records.push({
      ...source,
      id: makeId(),
      taskBatchId: batch.id,
      taskCreatedAt: Number(source.taskCreatedAt) || Date.now(),
      taskRemoved: false,
      subjectId,
      subjectName: subjects.find(item => item.id === subjectId)?.name || source.subjectName || '',
      partialId,
      categoryId,
      categoryName: source.categoryName || recordParams(academicPartials.find(item => item.id === partialId), subjectId).find(item => item.id === categoryId)?.name || '',
      tasksDelivered: delivered,
      tasksTotal: 1,
      score: delivered ? 10 : 0,
      max: 10,
      note
    });
  }
  writeStore('evalpro-roster-v1', roster);
  renderRoster();
  renderTaskManager();
  if (typeof renderProfile === 'function') renderProfile();
  refreshGroupActivityEditor();
  toast(`${batch.record.title || 'Actividad'} guardada para ${student.name}: ${delivered ? 'entregada' : 'pendiente'}.`);
}

function deleteIndividualGroupActivity(row) {
  const student = roster.find(item => String(item.id) === String($('recordStudent')?.value));
  const subjectId = $('recordSubject')?.value;
  const partialId = $('recordPartial')?.value;
  const categoryId = row?.dataset.groupActivityCategory;
  const batchId = row?.dataset.groupActivityRow;
  const batch = taskBatchesFor(subjectId, partialId, categoryId).find(item => String(item.id) === String(batchId));
  const record = batch?.records.find(item => String(item.student.id) === String(student?.id) && !item.record.taskRemoved)?.record;
  if (!student || !batch || !record) return toast('Esta actividad no está registrada para el alumno.');
  if (!confirm(`¿Quitar “${batch.record.title || 'Actividad'}” del registro de ${student.name}? Se conservará para los demás alumnos.`)) return;
  Object.assign(record, { taskRemoved: true, tasksDelivered: 0, tasksTotal: 1, score: 0, max: 0 });
  writeStore('evalpro-roster-v1', roster);
  renderRoster();
  renderTaskManager();
  if (typeof renderProfile === 'function') renderProfile();
  refreshGroupActivityEditor();
  toast(`Se quitó “${batch.record.title || 'Actividad'}” del registro de ${student.name}.`);
}

function connectGroupActivityEditor() {
  ['recordSubject', 'recordPartial', 'recordCategory'].forEach(id => {
    $(id)?.addEventListener('change', refreshGroupActivityEditor);
  });
  const baseRefreshStudents = window.refreshRecordSubjects;
  if (typeof baseRefreshStudents === 'function') {
    window.refreshRecordSubjects = function (...args) {
      const result = baseRefreshStudents.apply(this, args);
      refreshGroupActivityEditor();
      return result;
    };
  }
  const baseEditRecord = window.editRecord;
  if (typeof baseEditRecord === 'function') {
    window.editRecord = function (...args) {
      const result = baseEditRecord.apply(this, args);
      refreshGroupActivityEditor();
      return result;
    };
  }
  refreshGroupActivityEditor();
}

document.addEventListener('DOMContentLoaded', () => {
  const date = $('taskManagerDate');
  if (date && !date.value) date.value = today();
  connectGroupActivityEditor();
  renderTaskManager();
});
