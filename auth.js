// auth.js
const SUPABASE_URL = 'https://xsciqtvfknxjpsdgytsv.supabase.co'; // Reemplaza con tu URL
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhzY2lxdHZma254anBzZGd5dHN2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzQ3NTQyNjgsImV4cCI6MjA5MDMzMDI2OH0.9GG43QuwzXYO_D6hDX1Ga0zZISgCJzJS3Wf_09lcmXk'; // Reemplaza con tu clave anónima

let currentUser = null;
let isSavingRanking = false;
let pendingRankingData = null;

// Inicializar cliente de Supabase sin colisionar con el global 'supabase'
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Función para registrar usuario
async function registerUser(username, password) {
  try {
    // Verificar si el usuario ya existe
    const { data: existingUser, error: checkError } = await supabaseClient
      .from('users')
      .select('username')
      .eq('username', username)
      .maybeSingle();

    if (checkError) throw checkError;

    if (existingUser) {
      return { success: false, error: 'El usuario ya existe' };
    }

    // Hash simple de contraseña (en producción usar bcrypt, pero para este caso simple está bien)
    const hashedPassword = btoa(password);

    // Crear nuevo usuario
    const { data, error } = await supabaseClient
      .from('users')
      .insert([
        {
          username: username,
          password: hashedPassword
        }
      ])
      .select()
      .single();

    if (error) throw error;

    currentUser = data;
    return { success: true, user: data };
  } catch (error) {
    console.error('Error en registro:', error);
    return { success: false, error: error.message };
  }
}

// Función para login
async function loginUser(username, password) {
  try {
    const hashedPassword = btoa(password);

    const { data, error } = await supabaseClient
      .from('users')
      .select('*')
      .eq('username', username)
      .eq('password', hashedPassword)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return { success: false, error: 'Usuario o contraseña incorrectos' };
    }

    currentUser = data;
    return { success: true, user: data };
  } catch (error) {
    console.error('Error en login:', error);
    return { success: false, error: error.message };
  }
}

// Función para guardar datos del ranking (segura ante llamadas en cada batalla)
async function saveRankingData(data) {
  if (!currentUser) {
    return { success: false, error: 'No hay usuario autenticado' };
  }

  // Si ya hay un guardado en curso, guardamos el último estado pendiente
  if (isSavingRanking) {
    pendingRankingData = data;
    return { success: true, queued: true };
  }

  isSavingRanking = true;
  let currentPayload = data;

  try {
    while (currentPayload) {
      pendingRankingData = null;

      const rankingData = {
        user_id: currentUser.id,
        sorted_index_list: currentPayload.sortedIndexList,
        record_data_list: currentPayload.recordDataList,
        parent_index_list: currentPayload.parentIndexList,
        left_index: currentPayload.leftIndex,
        left_inner_index: currentPayload.leftInnerIndex,
        right_index: currentPayload.rightIndex,
        right_inner_index: currentPayload.rightInnerIndex,
        battle_no: currentPayload.battleNo,
        sorted_no: currentPayload.sortedNo,
        pointer: currentPayload.pointer,
        total_battles: currentPayload.totalBattles
      };

      const { error } = await supabaseClient
        .from('user_rankings')
        .upsert(rankingData, { onConflict: 'user_id' });

      if (error) throw error;

      // Si hubo otro voto/batalla mientras guardábamos, guardamos el más reciente
      currentPayload = pendingRankingData;
    }

    return { success: true };
  } catch (error) {
    console.error('Error al guardar:', error);
    return { success: false, error: error.message };
  } finally {
    isSavingRanking = false;
  }
}

// Función para cargar datos del ranking
async function loadRankingData() {
  if (!currentUser) {
    return { success: false, error: 'No hay usuario autenticado' };
  }

  try {
    const { data, error } = await supabaseClient
      .from('user_rankings')
      .select('*')
      .eq('user_id', currentUser.id)
      .limit(1)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return { success: false, error: 'No hay datos guardados para este usuario' };
    }

    return {
      success: true,
      data: {
        sortedIndexList: data.sorted_index_list,
        recordDataList: data.record_data_list,
        parentIndexList: data.parent_index_list,
        leftIndex: data.left_index,
        leftInnerIndex: data.left_inner_index,
        rightIndex: data.right_index,
        rightInnerIndex: data.right_inner_index,
        battleNo: data.battle_no,
        sortedNo: data.sorted_no,
        pointer: data.pointer,
        totalBattles: data.total_battles
      }
    };
  } catch (error) {
    console.error('Error al cargar:', error);
    return { success: false, error: error.message };
  }
}

// Función para cerrar sesión
function logout() {
  currentUser = null;
  pendingRankingData = null;
}

// Función para obtener usuario actual
function getCurrentUser() {
  return currentUser;
}
```[cite: 2]

Reemplaza el contenido de `auth.js`, haz una recarga forzada (`Ctrl + Shift + R`) y prueba el login de nuevo[cite: 2]. ¿Ya pasa limpio?
