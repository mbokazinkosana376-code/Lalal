const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const yts = require('yt-search');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const client = new Client({
  authStrategy: new LocalAuth()
});

// Store user balances
const balances = {};

client.on('qr', (qr) => {
  qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
  console.log('✅ Bot is ready!');
});

client.on('message', async (message) => {
  const from = message.from;
  const body = message.body.toLowerCase().trim();
  
  // Initialize balance if new user
  if (!balances[from]) {
    balances[from] = 1000;
  }

  try {
    // Help command
    if (body === '#help') {
      const helpText = `
🤖 *WhatsApp Bot Commands*

💬 *Messaging*
- Just send any message to chat

🎲 *Gambling Games (Fake Coins)*
- #dice [amount] [number 1-6]
  Example: #dice 100 5
- #card [amount] [red/black]
  Example: #card 50 red
- #coin [amount] [heads/tails]
  Example: #coin 25 heads

🎬 *Videos*
- #yt [search query]
  Example: #yt funny cats
- #web [search query]
  Example: #web meme compilation

💰 *Wallet*
- #balance - Check your coins
- #reset - Reset to 1000 coins

Your balance: *${balances[from]} coins*
      `;
      await message.reply(helpText);
    }

    // Balance command
    else if (body === '#balance') {
      await message.reply(`💰 Your balance: *${balances[from]} coins*`);
    }

    // Reset balance command
    else if (body === '#reset') {
      balances[from] = 1000;
      await message.reply('✅ Balance reset to *1000 coins*');
    }

    // YouTube video download and send
    else if (body.startsWith('#yt ')) {
      const query = body.slice(4);
      await message.reply('🔍 Searching YouTube...');
      
      try {
        const results = await yts(query);
        if (results.videos.length === 0) {
          await message.reply('❌ No videos found');
          return;
        }

        const video = results.videos[0];
        const videoUrl = video.url;
        
        // Get video info
        const caption = `
🎬 *${video.title}*
👤 ${video.author.name}
⏱️ ${video.duration}
👀 ${video.views} views
🔗 ${videoUrl}
        `;

        // Try to download and send (using video preview)
        // Note: Direct YouTube download requires additional dependencies
        // Sending link with preview for now
        await message.reply(caption);
        
      } catch (error) {
        console.log('YouTube error:', error.message);
        await message.reply('❌ Error searching YouTube');
      }
    }

    // Web video search (Bing Video Search simulation)
    else if (body.startsWith('#web ')) {
      const query = body.slice(5);
      await message.reply(`🌐 Web search for "${query}"\n🔗 Searching for videos...`);
      
      // Simulate web video search result
      const webResults = [
        { title: 'Video compilation: ' + query, url: 'https://example.com/video' },
        { title: 'Best of: ' + query, url: 'https://example.com/video2' }
      ];

      const resultText = webResults.map((v, i) => 
        `${i + 1}. ${v.title}\n${v.url}`
      ).join('\n\n');

      await message.reply(resultText);
    }

    // Dice game
    else if (body.startsWith('#dice ')) {
      const parts = body.slice(6).split(' ');
      const amount = parseInt(parts[0]);
      const guess = parseInt(parts[1]);

      if (isNaN(amount) || isNaN(guess) || guess < 1 || guess > 6) {
        await message.reply('❌ Usage: #dice [amount] [number 1-6]\nExample: #dice 100 5');
        return;
      }

      if (amount > balances[from]) {
        await message.reply(`❌ Not enough coins! You have ${balances[from]}`);
        return;
      }

      const roll = Math.floor(Math.random() * 6) + 1;
      const won = roll === guess;

      if (won) {
        balances[from] += amount;
        await message.reply(`🎲 Rolled: ${roll}\n✅ YOU WON! +${amount} coins\n💰 New balance: ${balances[from]}`);
      } else {
        balances[from] -= amount;
        await message.reply(`🎲 Rolled: ${roll}\n❌ You lost! -${amount} coins\n💰 New balance: ${balances[from]}`);
      }
    }

    // Card flip game
    else if (body.startsWith('#card ')) {
      const parts = body.slice(6).split(' ');
      const amount = parseInt(parts[0]);
      const guess = parts[1];

      if (isNaN(amount) || !['red', 'black'].includes(guess)) {
        await message.reply('❌ Usage: #card [amount] [red/black]\nExample: #card 50 red');
        return;
      }

      if (amount > balances[from]) {
        await message.reply(`❌ Not enough coins! You have ${balances[from]}`);
        return;
      }

      const card = Math.random() > 0.5 ? 'red' : 'black';
      const won = card === guess;

      if (won) {
        balances[from] += amount;
        await message.reply(`🃏 Card: ${card}\n✅ YOU WON! +${amount} coins\n💰 New balance: ${balances[from]}`);
      } else {
        balances[from] -= amount;
        await message.reply(`🃏 Card: ${card}\n❌ You lost! -${amount} coins\n💰 New balance: ${balances[from]}`);
      }
    }

    // Coin flip game
    else if (body.startsWith('#coin ')) {
      const parts = body.slice(6).split(' ');
      const amount = parseInt(parts[0]);
      const guess = parts[1];

      if (isNaN(amount) || !['heads', 'tails'].includes(guess)) {
        await message.reply('❌ Usage: #coin [amount] [heads/tails]\nExample: #coin 25 heads');
        return;
      }

      if (amount > balances[from]) {
        await message.reply(`❌ Not enough coins! You have ${balances[from]}`);
        return;
      }

      const flip = Math.random() > 0.5 ? 'heads' : 'tails';
      const won = flip === guess;

      if (won) {
        balances[from] += amount;
        await message.reply(`🪙 Result: ${flip}\n✅ YOU WON! +${amount} coins\n💰 New balance: ${balances[from]}`);
      } else {
        balances[from] -= amount;
        await message.reply(`🪙 Result: ${flip}\n❌ You lost! -${amount} coins\n💰 New balance: ${balances[from]}`);
      }
    }

    // Regular messages
    else if (message.body.length > 0 && !body.startsWith('#')) {
      await message.reply(`👋 Thanks for your message: "${message.body}"\n\nType #help for available commands`);
    }

  } catch (error) {
    console.error('Error:', error);
    await message.reply('❌ An error occurred');
  }
});

client.initialize();
