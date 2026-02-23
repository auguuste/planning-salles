// 1️⃣ Connexion Supabase
const supabaseUrl = 'https://ustteeakseqjggobmadt.supabase.co'; // remplace par ton URL Supabase
const supabaseKey = 'sb_publishable_D-8SuxO1fHxP9e4tNq5q7A_PXsF6d-B'; // remplace par ta clé publique
const supabase = supabase.createClient(supabaseUrl, supabaseKey);

// 2️⃣ Initialisation FullCalendar
document.addEventListener('DOMContentLoaded', async function() {
  const calendarEl = document.getElementById('calendar');
  const calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'timeGridWeek',
    slotMinTime: '08:00:00',
    slotMaxTime: '18:00:00',
    nowIndicator: true,
    events: await fetchReservations(),
    eventColor: '#3788d8'
  });
  calendar.render();
});

async function checkLogin(username, password) {
  // Cherche l'utilisateur
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('username', username)
    .single();

  if (error || !data) return null;

  // Vérifie le mot de passe hashé avec crypt (Supabase)
  const { data: valid, error: err } = await supabase.rpc('check_password', {
    p_username: username,
    p_password: password
  });

  return valid ? data : null;
}

// 3️⃣ Fonction pour récupérer les réservations
async function fetchReservations() {
  const { data, error } = await supabase
    .from('reservations')
    .select(`start_time,end_time,room_id,users(username)`)
    .order('start_time', { ascending: true });

  if (error) {
    console.error(error);
    return [];
  }

  return data.map(r => ({
    title: `Salle ${r.room_id} - ${r.users.username}`,
    start: r.start_time,
    end: r.end_time,
    color: r.room_id === 1 ? '#3788d8' : '#28a745'
  }));
}

document.getElementById('bookingForm').addEventListener('submit', async function(e) {
  e.preventDefault();

  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const roomId = parseInt(document.getElementById('roomSelect').value);
  const date = document.getElementById('date').value;
  const startTime = document.getElementById('startTime').value;
  const endTime = document.getElementById('endTime').value;
  const wanted = document.getElementById('wantedButNotGranted').checked;

  // 1️⃣ Vérifier login
  const user = await checkLogin(username, password);
  if (!user) {
    alert('Pseudo ou mot de passe incorrect');
    return;
  }

  // 2️⃣ Vérifier conflit
  const startDateTime = `${date}T${startTime}`;
  const endDateTime = `${date}T${endTime}`;

  const { data: conflicts } = await supabase
    .from('reservations')
    .select('*')
    .eq('room_id', roomId)
    .lt('start_time', endDateTime)
    .gt('end_time', startDateTime);

  if (conflicts.length > 0) {
    alert('Créneau déjà réservé !');
    return;
  }

  // 3️⃣ Ajouter réservation
  const { error } = await supabase
    .from('reservations')
    .insert([{
      user_id: user.id,
      room_id: roomId,
      start_time: startDateTime,
      end_time: endDateTime,
      wanted_but_not_granted: wanted
    }]);

  if (error) {
    alert('Erreur lors de la réservation');
    console.error(error);
    return;
  }

  alert('Réservation réussie !');

  // 4️⃣ Rafraîchir le calendrier
  const calendarEl = document.getElementById('calendar');
  calendarEl.innerHTML = '';
  const calendar = new FullCalendar.Calendar(calendarEl, {
    initialView: 'timeGridWeek',
    slotMinTime: '08:00:00',
    slotMaxTime: '18:00:00',
    nowIndicator: true,
    events: await fetchReservations(),
    eventColor: '#3788d8'
  });
  calendar.render();
});