package com.snapsortai

import android.app.job.JobParameters
import android.app.job.JobService
import com.facebook.react.ReactInstanceEventListener
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.facebook.react.jstasks.HeadlessJsTaskContext
import com.facebook.react.jstasks.HeadlessJsTaskEventListener
import com.facebook.react.modules.core.DeviceEventManagerModule

/** Use the same JS runtime and SQLite connection as the foreground gallery. */
class IndexJob : JobService(), ReactInstanceEventListener, HeadlessJsTaskEventListener {
    private val manager get() = (application as MainApplication).reactNativeHost.reactInstanceManager
    private var params: JobParameters? = null
    private var tasks: HeadlessJsTaskContext? = null
    private var taskId = -1

    override fun onStartJob(job: JobParameters): Boolean {
        params = job
        val context = manager.currentReactContext
        if (context != null) onReactContextInitialized(context)
        else {
            manager.addReactInstanceEventListener(this)
            if (!manager.hasStartedCreatingInitialContext()) manager.createReactContextInBackground()
        }
        return true
    }

    override fun onReactContextInitialized(context: ReactContext) {
        manager.removeReactInstanceEventListener(this)
        if (params == null) return
        val queue = HeadlessJsTaskContext.getInstance(context)
        tasks = queue
        queue.addTaskEventListener(this)
        taskId = queue.startTask(HeadlessJsTaskConfig("SnapIndex", Arguments.createMap(), 120000L, true))
    }

    override fun onHeadlessJsTaskStart(id: Int) = Unit

    override fun onHeadlessJsTaskFinish(id: Int) {
        if (id != taskId) return
        val job = params ?: return
        detach()
        jobFinished(job, false)
    }

    private fun detach() {
        params = null
        manager.removeReactInstanceEventListener(this)
        tasks?.removeTaskEventListener(this)
        tasks = null
    }

    override fun onStopJob(job: JobParameters): Boolean {
        detach()
        manager.currentReactContext?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
            ?.emit("StopSnapIndex", null)
        return true
    }
}
