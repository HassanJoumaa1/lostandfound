// Authentication State
let currentUser = null;

// Define the admin email - SPECIFIC ADMIN EMAIL
const ADMIN_EMAIL = "admin@liu.edu.lb";  // This is the ONLY admin email

async function checkSession() {
  if (!supabaseClient) {
    console.warn('Supabase client not ready');
    return false;
  }
  
  try {
    const { data: { session }, error } = await supabaseClient.auth.getSession();
    if (error) throw error;
    
    if (session) {
      console.log('Session user email:', session.user.email);
      console.log('Admin email configured:', ADMIN_EMAIL);
      
      // Check if user email matches admin email (EXACT MATCH)
      const isAdminEmail = (session.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
      console.log('Is admin email?', isAdminEmail);
      
      // Fetch user profile from custom users table
      const { data: profile, error: profileError } = await supabaseClient
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single();
      
      if (!profileError && profile) {
        console.log('Profile found:', profile);
        currentUser = {
          id: session.user.id,
          email: session.user.email,
          name: profile.full_name,
          // ONLY admin if email matches admin@liu.edu.lb
          role: isAdminEmail ? 'admin' : (profile.role || 'student'),
          student_id: profile.student_id
        };
      } else {
        console.log('No profile found, creating fallback');
        // Fallback if profile not found
        currentUser = {
          id: session.user.id,
          email: session.user.email,
          name: session.user.email.split('@')[0],
          role: isAdminEmail ? 'admin' : 'student'
        };
        
        // Try to create profile
        try {
          const { error: insertError } = await supabaseClient
            .from('users')
            .insert([{
              id: session.user.id,
              email: session.user.email,
              full_name: currentUser.name,
              role: currentUser.role,
              student_id: ''
            }]);
          
          if (insertError) {
            console.error('Profile creation error:', insertError);
          } else {
            console.log('Profile created successfully with role:', currentUser.role);
          }
        } catch (e) {
          console.error('Exception creating profile:', e);
        }
      }
      
      console.log('Final currentUser:', currentUser);
      updateAuthUI();
      return true;
    }
  } catch (error) {
    console.error('Session check error:', error);
  }
  
  currentUser = null;
  updateAuthUI();
  return false;
}

async function signUp(email, password, fullName, studentId) {
  if (!supabaseClient) {
    showToast('Supabase not configured');
    return false;
  }
  
  // Check if trying to sign up with admin email
  if (email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    showToast('This email is reserved for administrator. Please use a different email.');
    return false;
  }
  
  // Validate LIU email format (allow students and faculty)
  if (!email.endsWith('@students.liu.edu.lb') && !email.endsWith('@liu.edu.lb')) {
    showToast('Please use your LIU email (@students.liu.edu.lb or @liu.edu.lb)');
    return false;
  }
  
  // Regular users always get 'student' role
  const userRole = 'student';
  
  console.log('Signing up with role:', userRole);
  
  try {
    const { data: authData, error: signUpError } = await supabaseClient.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: fullName,
          student_id: studentId,
          role: userRole
        }
      }
    });
    
    if (signUpError) {
      if (signUpError.message && signUpError.message.includes('rate_limit')) {
        showToast('Too many signup attempts. Please wait a few minutes and try again.');
      } else {
        showToast(signUpError.message || 'Sign up failed');
      }
      throw signUpError;
    }
    
    if (authData.user) {
      console.log('User created:', authData.user.id);
      
      // Create user profile in custom users table
      const { error: profileError } = await supabaseClient
        .from('users')
        .insert([{
          id: authData.user.id,
          email: email,
          full_name: fullName,
          student_id: studentId,
          role: userRole,
          created_at: new Date().toISOString()
        }]);
      
      if (profileError) {
        console.error('Profile creation error:', profileError);
      } else {
        console.log('Profile created with role:', userRole);
      }
      
      showToast('Account created successfully! Please sign in.');
      return true;
    }
  } catch (error) {
    console.error('Sign up error:', error);
    if (!error.message || !error.message.includes('rate_limit')) {
      showToast(error.message || 'Sign up failed. Please try again.');
    }
    return false;
  }
  return false;
}

async function signIn(email, password) {
  if (!supabaseClient) {
    showToast('Supabase not configured');
    return false;
  }
  
  try {
    const { data: { session }, error } = await supabaseClient.auth.signInWithPassword({
      email: email,
      password: password
    });
    
    if (error) {
      if (error.message && error.message.includes('Invalid login credentials')) {
        showToast('Invalid email or password');
      } else if (error.message && error.message.includes('rate_limit')) {
        showToast('Too many login attempts. Please wait a moment.');
      } else {
        showToast(error.message || 'Sign in failed');
      }
      throw error;
    }
    
    if (session) {
      console.log('User signed in:', session.user.email);
      
      // Check if this is the admin email (EXACT MATCH)
      const isAdminEmail = (session.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
      console.log('Is admin email?', isAdminEmail);
      
      // Fetch user profile
      let userRole = isAdminEmail ? 'admin' : 'student';
      
      const { data: profile, error: profileError } = await supabaseClient
        .from('users')
        .select('*')
        .eq('id', session.user.id)
        .single();
      
      if (!profileError && profile) {
        console.log('Profile found:', profile);
        // Override role: admin email ALWAYS gets admin role
        userRole = isAdminEmail ? 'admin' : profile.role;
        currentUser = {
          id: session.user.id,
          email: session.user.email,
          name: profile.full_name,
          role: userRole,
          student_id: profile.student_id
        };
      } else {
        console.log('No profile found, creating one');
        currentUser = {
          id: session.user.id,
          email: session.user.email,
          name: session.user.email.split('@')[0],
          role: userRole
        };
        
        // Create profile
        try {
          await supabaseClient
            .from('users')
            .insert([{
              id: session.user.id,
              email: session.user.email,
              full_name: currentUser.name,
              role: userRole,
              student_id: ''
            }]);
          console.log('Profile created with role:', userRole);
        } catch (e) {
          console.error('Error creating profile:', e);
        }
      }
      
      console.log('Final user role:', currentUser.role);
      
      // Store session in localStorage for persistence
      localStorage.setItem('lf_user', JSON.stringify({
        id: currentUser.id,
        email: currentUser.email,
        name: currentUser.name,
        role: currentUser.role
      }));
      
      updateAuthUI();
      
      if (currentUser.role === 'admin') {
        showToast(`Welcome Admin, ${currentUser.name}!`);
      } else {
        showToast(`Welcome back, ${currentUser.name}!`);
      }
      return true;
    }
  } catch (error) {
    console.error('Sign in error:', error);
    return false;
  }
  return false;
}

async function signOut() {
  if (!supabaseClient) return;
  
  try {
    const { error } = await supabaseClient.auth.signOut();
    if (error) throw error;
    
    currentUser = null;
    localStorage.removeItem('lf_user');
    updateAuthUI();
    showToast('Signed out successfully');
  } catch (error) {
    console.error('Sign out error:', error);
    showToast('Error signing out');
  }
}

function updateAuthUI() {
  const signInBtn = document.getElementById('signInBtn');
  const signUpBtn = document.getElementById('signUpBtn');
  const signOutBtn = document.getElementById('signOutBtn');
  const userDisplay = document.getElementById('userDisplay');
  const adminBtn = document.getElementById('adminBtn');
  
  console.log('updateAuthUI called, currentUser:', currentUser);
  
  if (currentUser) {
    if (signInBtn) signInBtn.style.display = 'none';
    if (signUpBtn) signUpBtn.style.display = 'none';
    if (signOutBtn) signOutBtn.style.display = 'inline';
    if (userDisplay) {
      userDisplay.style.display = 'inline';
      userDisplay.innerHTML = `👤 ${currentUser.name} (${currentUser.role})`;
    }
    // Show admin button ONLY for admin@liu.edu.lb
    if (adminBtn) {
      console.log('User role:', currentUser.role);
      if (currentUser.role === 'admin') {
        adminBtn.style.display = 'inline-flex';
        console.log('Admin button shown');
      } else {
        adminBtn.style.display = 'none';
        console.log('Admin button hidden - user is not admin');
      }
    }
  } else {
    if (signInBtn) signInBtn.style.display = 'inline';
    if (signUpBtn) signUpBtn.style.display = 'inline';
    if (signOutBtn) signOutBtn.style.display = 'none';
    if (userDisplay) userDisplay.style.display = 'none';
    if (adminBtn) adminBtn.style.display = 'none';
  }
}

function loadSession() {
  const saved = localStorage.getItem('lf_user');
  if (saved) {
    try {
      const userData = JSON.parse(saved);
      currentUser = userData;
      console.log('Loaded saved user:', currentUser);
      updateAuthUI();
      // Verify session with Supabase
      checkSession();
    } catch (e) {
      console.error('Error loading saved session:', e);
    }
  } else {
    checkSession();
  }
}
// Show/hide pages based on auth state
function showLandingPage() {
  const landingPage = document.getElementById('landingPage');
  const mainPortal = document.getElementById('mainPortal');
  
  if (landingPage) landingPage.style.display = 'block';
  if (mainPortal) mainPortal.style.display = 'none';
}

function showMainPortal() {
  const landingPage = document.getElementById('landingPage');
  const mainPortal = document.getElementById('mainPortal');
  
  if (landingPage) landingPage.style.display = 'none';
  if (mainPortal) mainPortal.style.display = 'block';
}

// Update the updateAuthUI function
function updateAuthUI() {
  const signInBtn = document.getElementById('signInBtn');
  const signUpBtn = document.getElementById('signUpBtn');
  const signOutBtn = document.getElementById('signOutBtn');
  const userDisplay = document.getElementById('userDisplay');
  const userDisplayPortal = document.getElementById('userDisplayPortal');
  const adminBtn = document.getElementById('adminBtn');
  
  if (currentUser) {
    // Show main portal, hide landing page
    showMainPortal();
    
    if (signInBtn) signInBtn.style.display = 'none';
    if (signUpBtn) signUpBtn.style.display = 'none';
    if (signOutBtn) signOutBtn.style.display = 'inline';
    if (userDisplay) {
      userDisplay.style.display = 'inline';
      userDisplay.innerHTML = `👤 ${currentUser.name} (${currentUser.role})`;
    }
    if (userDisplayPortal) {
      userDisplayPortal.innerHTML = `👤 ${currentUser.name} (${currentUser.role})`;
    }
    if (adminBtn) {
      adminBtn.style.display = currentUser.role === 'admin' ? 'inline-flex' : 'none';
    }
  } else {
    // Show landing page, hide main portal
    showLandingPage();
    
    if (signInBtn) signInBtn.style.display = 'inline';
    if (signUpBtn) signUpBtn.style.display = 'inline';
    if (signOutBtn) signOutBtn.style.display = 'none';
    if (userDisplay) userDisplay.style.display = 'none';
    if (userDisplayPortal) userDisplayPortal.innerHTML = '';
    if (adminBtn) adminBtn.style.display = 'none';
  }
}

// Update landing page stats
async function updateLandingStats() {
  const totalSpan = document.getElementById('landingTotal');
  const returnedSpan = document.getElementById('landingReturned');
  const heldSpan = document.getElementById('landingHeld');
  
  if (totalSpan) totalSpan.textContent = allItems.length;
  if (returnedSpan) returnedSpan.textContent = allItems.filter(i => i.status === 'resolved').length;
  if (heldSpan) heldSpan.textContent = allItems.filter(i => i.type === 'found' && i.status !== 'resolved').length;
}

// Make ADMIN_EMAIL available globally for settings page
window.ADMIN_EMAIL = ADMIN_EMAIL;