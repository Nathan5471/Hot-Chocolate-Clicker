# Hot Chocolate Clicker

## Description

This is a real time multiplayer clicker game. It is like every other clicker game, but multiple people can be playing in the same game. So everyone can click and contribute to the same total. Players can also make purchases that benefit everyone and take from the shared pool. It also features a real time player count so you can see how many people are currently in your game. Check it out at [hc.nathanc.me](https://hc.nathanc.me).

## Technologies

For the frontend I kept it simple and only used React and TypeScript. Instead of using CSS, I used TailwindCSS. The backend is built with Node, Express, and TypeScript. For real time communication I used Socket.io and the database is done with Prisma and Postgres.

## Deployment

This is deployed with Docker. If you want to host it yourself, use the docker-compose.yaml file, make sure to fill in the environment variables.

## Demo Accounts

You can use the following test accounts can be used to test Hot Chocolate Click, the username and password are the same: test and test2. To use both accounts at the same time you need to use multiple browsers or the same browser with one being in private mode.

## Hack Club Terra

I updated this project for Hack Club's Terra ([terra.hackclub.com](https://terra.hackclub.com))! I added a few features in this update including accounts, friends, and new settings for games. The account are pretty simple and you just need to create one to play. You are able to add friends and manage them. You are also able to block people if you don't want them to send you friend requests. Game's now support three privacy settings: public, password protected, and friends only. That's why I built the friends feature. I also drew a really cool hot chocolate to replace the stock image that I found off the internet. It even has "HC" and a clicker symbol to represent Hot Chocolate Clicker!

## Screenshots

<img width="2879" height="1560" alt="image" src="https://github.com/user-attachments/assets/198690b4-0e63-438f-905d-87f4b37e64f3" />

<img width="2879" height="1565" alt="image" src="https://github.com/user-attachments/assets/555a8d95-1017-4602-986e-7818b00fa010" />

<img width="2879" height="1565" alt="image" src="https://github.com/user-attachments/assets/7f023960-4f6a-4c01-a515-6dab2d70b6e8" />
