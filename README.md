# Welcome to your Expo app 👋

This is an [Expo](https://expo.dev) project created with [`create-expo-app`](https://www.npmjs.com/package/create-expo-app).

## Get started

1. Install dependencies

   ```bash
   npm install
   ```

2. Start the app

   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a

- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the **src/app** directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).

## Get a fresh project

When you're ready, run:

```bash
npm run reset-project
```

This command will move the starter code to the **example** directory and create a blank **src/app** directory where you can start developing.

### Other setup steps

- To set up ESLint for linting, run `npx expo lint`, or follow our guide on ["Using ESLint and Prettier"](https://docs.expo.dev/guides/using-eslint/)
- If you'd like to set up unit testing, follow our guide on ["Unit Testing with Jest"](https://docs.expo.dev/develop/unit-testing/)
- Learn more about the TypeScript setup in this template in our guide on ["Using TypeScript"](https://docs.expo.dev/guides/typescript/)

## Learn more

To learn more about developing your project with Expo, look at the following resources:

- [Expo documentation](https://docs.expo.dev/): Learn fundamentals, or go into advanced topics with our [guides](https://docs.expo.dev/guides).
- [Learn Expo tutorial](https://docs.expo.dev/tutorial/introduction/): Follow a step-by-step tutorial where you'll create a project that runs on Android, iOS, and the web.

## Join the community

Join our community of developers creating universal apps.

- [Expo on GitHub](https://github.com/expo/expo): View our open source platform and contribute.
- [Discord community](https://chat.expo.dev): Chat with Expo users and ask questions.

## Recuperação de conta (backend)

1. Em `bwego-backend`, copie `.env.example` para `.env` e configure MySQL,
   `RECOVERY_HASH_SECRET` (mínimo de 32 bytes), as credenciais SMTP e
   `KAMBA_API_KEY`/`KAMBA_SENDER_ID` aprovados. A chave Kamba fica apenas no
   servidor.
2. Com o MySQL activo, execute `npm run migrate` e depois `npm test`.
3. Inicie o backend com `npm run dev`. Configure `src/config/api.js` na app
   com o endereço alcançável do backend, terminado em `/api` (por exemplo,
   `http://10.0.2.2:3000/api` num emulador Android).
4. Inicie a app com `npx expo start` e teste o fluxo com uma conta existente.
   O pedido de SMS usa a API Kamba e pode consumir saldo; o email usa o SMTP
   configurado no backend.

## Confirmação de contactos no registo

O cadastro envia um código para o telefone por KambaSMS e outro para o email
por SMTP. A conta só é criada depois de os dois códigos serem verificados.
Para testar, configure primeiro as credenciais de ambos os serviços no `.env`
do backend, aplique as migrações com `npm run migrate` e use o ecrã Criar conta
na app. O pedido de códigos tem um limite de três por hora por IP, telefone e
email; cada código expira em cinco minutos e o token de cadastro em dez minutos.
