package com.somniel.iris;
import android.app.job.*;
import android.content.*;
public final class UpdateJob extends JobService{
 static void schedule(Context c){JobScheduler scheduler=c.getSystemService(JobScheduler.class);if(scheduler.getPendingJob(2701)==null)scheduler.schedule(new JobInfo.Builder(2701,new ComponentName(c,UpdateJob.class)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).setPeriodic(15*60*1000L).setPersisted(true).build());}
 @Override public boolean onStartJob(JobParameters p){Updater.executor.execute(()->{try{Updater.check(getApplicationContext(),false);}finally{jobFinished(p,false);}});return true;}
 @Override public boolean onStopJob(JobParameters p){return true;}
}
