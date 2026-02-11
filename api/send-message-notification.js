const { Expo } = require('expo-server-sdk');

const expo = new Expo();

module.exports = async (req, res) => {
  // Permitir CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { 
      pushToken, 
      matchId, 
      senderName, 
      senderPhoto,
      senderId,
      messageText 
    } = req.body;

    // Validaciones
    if (!pushToken) {
      return res.status(400).json({ error: 'pushToken is required' });
    }

    if (!Expo.isExpoPushToken(pushToken)) {
      return res.status(400).json({ error: 'Invalid Expo push token' });
    }

    // Truncar mensaje si es muy largo
    const truncatedMessage = messageText && messageText.length > 100 
      ? messageText.substring(0, 100) + '...' 
      : messageText;

    // Crear mensaje
    const message = {
      to: pushToken,
      sound: 'default',
      title: `💬 ${senderName}`,
      body: truncatedMessage || 'Te envió un mensaje',
      data: {
        type: 'message',
        matchId,
        senderId,
        senderName,
        senderPhoto,
      },
      priority: 'high',
    };

    // Enviar
    const chunks = expo.chunkPushNotifications([message]);
    const tickets = [];

    for (const chunk of chunks) {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    }

    console.log('✅ Notificación de mensaje enviada:', tickets);

    return res.status(200).json({ 
      success: true, 
      tickets 
    });

  } catch (error) {
    console.error('❌ Error enviando notificación de mensaje:', error);
    return res.status(500).json({ 
      error: 'Error sending message notification',
      details: error.message 
    });
  }
};