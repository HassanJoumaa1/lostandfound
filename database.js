// database.js
// Database operations for Lost & Found Portal

let allItems = [];

/**
 * Load all items from Supabase database
 */
async function loadItemsFromSupabase() {
  if (!supabaseClient) {
    console.warn('Supabase client not initialized');
    showToast('Database connection error. Please refresh the page.');
    return;
  }
  
  try {
    const { data, error } = await supabaseClient
      .from('lost_found_items')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error loading items:', error);
      showToast('Error loading items from database');
      allItems = [];
    } else {
      allItems = data || [];
      console.log(`Loaded ${allItems.length} items from database`);
    }
    // After allItems = data or []
if (typeof updateLandingStats === 'function') {
  updateLandingStats();
}
    // Re-render the UI if renderAll function exists
    if (typeof renderAll === 'function') {
      renderAll();
    }
  } catch (err) {
    console.error('Exception loading items:', err);
    allItems = [];
    if (typeof renderAll === 'function') {
      renderAll();
    }
  }
}

/**
 * Add a new item to the database
 * @param {Object} item - The item object to add
 */
async function addItemToDatabase(item) {
  console.log('addItemToDatabase called with:', item);
  
  if (!supabaseClient) {
    showToast('Database connection error');
    return false;
  }
  
  try {
    const { data, error } = await supabaseClient
      .from('lost_found_items')
      .insert([{
        id: item.id,
        type: item.type,
        title: item.title,
        category: item.category,
        location: item.location,
        description: item.description,
        date_occurred: item.date_occurred,
        poster_name: item.poster_name,
        poster_email: item.poster_email,
        status: item.status || 'active',
        created_at: item.created_at || new Date().toISOString()
      }])
      .select();
    
    if (error) {
      console.error('Error adding item:', error);
      showToast('Failed to submit report: ' + error.message);
      return false;
    }
    
    console.log('Item added successfully:', data);
    showToast(`Report ${item.id} submitted successfully!`);
    await loadItemsFromSupabase();
    return true;
  } catch (err) {
    console.error('Exception adding item:', err);
    showToast('Failed to submit report');
    return false;
  }
}

/**
 * Update an existing item in the database
 * @param {string} id - Item ID
 * @param {Object} updates - Fields to update
 */
async function updateItemInDatabase(id, updates) {
  if (!supabaseClient) {
    showToast('Database connection error');
    return false;
  }
  
  try {
    const { error } = await supabaseClient
      .from('lost_found_items')
      .update(updates)
      .eq('id', id);
    
    if (error) {
      console.error('Error updating item:', error);
      showToast('Failed to update item');
      return false;
    }
    
    await loadItemsFromSupabase();
    showToast('Item updated successfully');
    return true;
  } catch (err) {
    console.error('Exception updating item:', err);
    showToast('Failed to update item');
    return false;
  }
}

/**
 * Mark an item as resolved (returned to owner)
 * @param {string} id - Item ID
 */
async function markItemAsResolved(id) {
  if (!supabaseClient) {
    showToast('Database connection error');
    return false;
  }
  
  try {
    const { error } = await supabaseClient
      .from('lost_found_items')
      .update({ 
        status: 'resolved',
        resolved_at: new Date().toISOString()
      })
      .eq('id', id);
    
    if (error) {
      console.error('Error resolving item:', error);
      showToast('Failed to mark as resolved');
      return false;
    }
    
    await loadItemsFromSupabase();
    showToast('Item marked as returned');
    return true;
  } catch (err) {
    console.error('Exception resolving item:', err);
    showToast('Failed to mark as resolved');
    return false;
  }
}

/**
 * Delete an item from the database (admin only)
 * @param {string} id - Item ID
 */
async function deleteItemFromDatabase(id) {
  if (!supabaseClient) {
    showToast('Database connection error');
    return false;
  }
  
  if (!currentUser || (currentUser.role !== 'admin' && currentUser.role !== 'staff')) {
    showToast('Admin access required');
    return false;
  }
  
  const confirmDelete = confirm('Are you sure you want to delete this report? This action cannot be undone.');
  if (!confirmDelete) return false;
  
  try {
    const { error } = await supabaseClient
      .from('lost_found_items')
      .delete()
      .eq('id', id);
    
    if (error) {
      console.error('Error deleting item:', error);
      showToast('Failed to delete item');
      return false;
    }
    
    await loadItemsFromSupabase();
    showToast('Item deleted successfully');
    return true;
  } catch (err) {
    console.error('Exception deleting item:', err);
    showToast('Failed to delete item');
    return false;
  }
}

/**
 * Generate a new unique case ID
 * Format: C followed by incrementing number (C001, C002, etc.)
 */
function nextCaseId() {
  if (!allItems || allItems.length === 0) {
    return 'C001';
  }
  
  let maxNum = 0;
  for (let i = 0; i < allItems.length; i++) {
    const id = allItems[i].id;
    if (id && id.startsWith('C')) {
      const num = parseInt(id.substring(1), 10);
      if (!isNaN(num) && num > maxNum) {
        maxNum = num;
      }
    }
  }
  
  const nextNum = maxNum + 1;
  // Pad with zeros to make 3 digits (C001, C002, ..., C999)
  const paddedNum = nextNum.toString().padStart(3, '0');
  return `C${paddedNum}`;
}

/**
 * Get items by user ID
 * @param {string} userId - The user's ID
 */
async function getItemsByUser(userId) {
  if (!supabaseClient) return [];
  
  try {
    const { data, error } = await supabaseClient
      .from('lost_found_items')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error loading user items:', error);
      return [];
    }
    
    return data || [];
  } catch (err) {
    console.error('Exception loading user items:', err);
    return [];
  }
}

/**
 * Search items by keyword
 * @param {string} keyword - Search keyword
 */
async function searchItems(keyword) {
  if (!supabaseClient) return [];
  
  if (!keyword || keyword.trim() === '') {
    return allItems;
  }
  
  const searchTerm = keyword.toLowerCase();
  
  try {
    const { data, error } = await supabaseClient
      .from('lost_found_items')
      .select('*')
      .or(`title.ilike.%${searchTerm}%,description.ilike.%${searchTerm}%,location.ilike.%${searchTerm}%,id.ilike.%${searchTerm}%`)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Error searching items:', error);
      // Fallback to client-side search
      return allItems.filter(item => 
        item.title.toLowerCase().includes(searchTerm) ||
        item.description.toLowerCase().includes(searchTerm) ||
        item.location.toLowerCase().includes(searchTerm) ||
        item.id.toLowerCase().includes(searchTerm)
      );
    }
    
    return data || [];
  } catch (err) {
    console.error('Exception searching items:', err);
    return allItems;
  }
}

/**
 * Get statistics about items
 */
function getItemStats() {
  const total = allItems.length;
  const openLost = allItems.filter(i => i.type === 'lost' && i.status !== 'resolved').length;
  const foundItems = allItems.filter(i => i.type === 'found' && i.status !== 'resolved').length;
  const resolved = allItems.filter(i => i.status === 'resolved').length;
  
  return { total, openLost, foundItems, resolved };
}