# Make your own Paper Valley

You will need about fifteen minutes, two Google accounts (yours and the other person's), and free accounts at [Supabase](https://supabase.com) and [Vercel](https://vercel.com).

What you collect on the way:

| Setting | Where it comes from |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | step 2 |
| `NEXT_PUBLIC_SUPABASE_KEY` | step 2 |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | step 3 |
| `NEXT_PUBLIC_NAME` | the name on the door, `Paper Valley` if empty |
| `NEXT_PUBLIC_YEAR` | the year of your hub, `2027` if empty |
| `NEXT_PUBLIC_CURRENCY` | three letters, `EUR` if empty |

None of these is a secret. Every browser that opens your site receives them. If something asks you for a **secret** key, you are in the wrong place.

## 1. Get the code and answer the questions

```bash
git clone https://github.com/vvedenskyimykyta-source/paper-valley.git
cd paper-valley
npm install
npm run setup
```

Type the two emails you use with Google. Press Enter where you do not have an answer yet. You get two files, and git ignores both:

* `.env.local` with your settings
* `supabase/setup.local.sql` with the tables, the rules and your two emails

## 2. The database

1. Make a new project in the [Supabase dashboard](https://supabase.com/dashboard). Choose the region nearest to you.
2. Open **SQL Editor**, paste the whole `supabase/setup.local.sql` and press **Run**. It runs once, on an empty project. It says that nothing was returned, and that is right.
3. Open **Project Settings**, **API Keys**, and copy the **publishable** key. The project URL is in the **Connect** window or under **Data API**.

## 3. The door

Google says who is knocking, Supabase checks the list.

In the [Google Cloud console](https://console.cloud.google.com/auth/clients):

1. Make a project if you have none, and fill in the short form about the app: a name and your email.
2. In **Audience** choose **External**, leave it in **Testing**, and add both emails as **test users**. Do not publish it. Testing is a second lock.
3. In **Clients** press **Create client** and choose **Web application**.
4. Under **Authorized JavaScript origins** add `http://localhost:3000`.
5. Under **Authorized redirect URIs** add `http://localhost:3000/auth/google`.
6. Copy the **client ID**. It ends with `.apps.googleusercontent.com`. The client secret is not needed.

In Supabase:

7. Open **Authentication**, **Sign In / Providers**, **Google**. Turn it on and put your client ID into **Client IDs**. Leave "Skip nonce checks" off.
8. In the same list turn **Email** off. Nobody uses it here.

Write the three values into `.env.local`, or run `npm run setup` once more and answer everything again. Then:

```bash
npm run dev
```

Open http://localhost:3000 and come in with Google. Then try a third account, if you have one. It has to see "This valley is private".

## 4. Put it online

1. Push your copy to a **private** GitHub repository, or press the Deploy button in the README.
2. In [Vercel](https://vercel.com/new) import it and add the six settings from the table as Environment Variables.
3. Deploy. You get an address such as `https://our-year.vercel.app`. Your own domain can be added in **Settings**, **Domains**.
4. Go back to the Google client and add the new address to both lists:
   * origin `https://our-year.vercel.app`
   * redirect `https://our-year.vercel.app/auth/google`

Google may need a few minutes. After that, open the address on both phones and add it to the home screen.

The settings are built into the site, so after changing one of them on Vercel, press **Redeploy**.

## 5. The first evening

* Click your names in the corner and write your own. "One" and "Two" are only placeholders.
* Money: add your accounts with what is on them today, then the regular payments, then debts and jars.
* Goals: the shared one first.
* The first check-in is on Sunday. There is a button for it in your calendar on your page.

## If something is wrong

| What you see | What it means |
| --- | --- |
| A page that lists missing settings | They are not in `.env.local`, or on Vercel you did not redeploy after adding them |
| Google: `redirect_uri_mismatch` | The address with `/auth/google` at the end is not in the client's list, or not yet active |
| Google: access blocked, app in testing | This email is not among the test users |
| "This valley is private" for one of you | The email in the list is spelled differently. See below |
| "Google did not answer" | Google is off in Supabase, or the client ID there is another one |

### Change who can come in

In the Supabase SQL editor:

```sql
select * from public.members;
update public.members set email = 'new@example.com' where who = 'b';
```

Write the email in lower case. Add it to the Google test users too.

### Another year

One hub holds one year. For the next one, make a new Supabase project with `NEXT_PUBLIC_YEAR` set to it, and keep the old one to look back at. Download everything as an Excel file first, it is on your page under Settings.

### Moving to a newer version

`git pull`, then compare `supabase/schema.sql` with what you have. The code never changes your database by itself.
